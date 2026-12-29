// Finger-tracing & drawing canvas engine for iPad / touch devices

function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function samplePolyline(points, stepPx = 10) {
  if (points.length < 2) return [...points];
  const sampled = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const p0 = points[i - 1];
    const p1 = points[i];
    const d = dist(p0, p1);
    const count = Math.max(1, Math.floor(d / stepPx));
    for (let s = 1; s <= count; s++) {
      const t = s / count;
      sampled.push({ x: p0.x + (p1.x - p0.x) * t, y: p0.y + (p1.y - p0.y) * t });
    }
  }
  return sampled;
}

export class TracingBoard {
  constructor({ guideCanvas, drawCanvas, confettiCanvas, onStrokeComplete, onStrokeWrong, onAllComplete }) {
    this.guideCanvas = guideCanvas;
    this.drawCanvas = drawCanvas;
    this.confettiCanvas = confettiCanvas;

    this.gCtx = guideCanvas.getContext('2d');
    this.dCtx = drawCanvas.getContext('2d');
    this.cCtx = confettiCanvas.getContext('2d');

    this.onStrokeComplete = onStrokeComplete;
    this.onStrokeWrong = onStrokeWrong;
    this.onAllComplete = onAllComplete;

    this.item = null;
    this.currentStrokeIdx = 0;
    this.freeDraw = false;
    this.speed = 'fast'; // 'slow' | 'normal' | 'fast'
    this.color = '#FF595E';
    this.rainbowHue = 0;

    this.isDrawing = false;
    this.lastPoint = null;
    this.activeWaypoints = [];
    this.coveredSet = new Set();
    this.shapeCoveredSet = new Set();
    this.shapeStrokeCount = 0;
    this.totalStrokeSamples = 0;
    this.onPathSamples = 0;
    this.farOffSamples = 0;
    this.preStrokeSnapshot = null;
    this.completed = false;

    this.demoAnimId = null;
    this.confettiAnimId = null;
    this.pulseAnimId = null;

    this.width = 600;
    this.height = 500;
    this.dpr = window.devicePixelRatio || 1;

    this._bindEvents();
    this.resize();
    this._startPulseLoop();
  }

  _bindEvents() {
    this.drawCanvas.addEventListener('pointerdown', (e) => this._onDown(e));
    this.drawCanvas.addEventListener('pointermove', (e) => this._onMove(e));
    window.addEventListener('pointerup', (e) => this._onUp(e));
    window.addEventListener('pointercancel', (e) => this._onUp(e));

    // Prevent iPad Safari from scrolling, exiting fullscreen, or showing toolbars on downward swipes
    const blockTouch = (e) => e.preventDefault();
    this.drawCanvas.addEventListener('touchstart', blockTouch, { passive: false });
    this.drawCanvas.addEventListener('touchmove', blockTouch, { passive: false });
    this.drawCanvas.parentElement.addEventListener('touchmove', blockTouch, { passive: false });

    window.addEventListener('resize', () => this.resize());
    window.addEventListener('orientationchange', () => {
      window.scrollTo(0, 0);
      setTimeout(() => this.resize(), 150);
      setTimeout(() => this.resize(), 350);
    });
    if (typeof ResizeObserver !== 'undefined' && this.drawCanvas.parentElement) {
      this._ro = new ResizeObserver(() => this.resize());
      this._ro.observe(this.drawCanvas.parentElement);
    }
  }

  resize() {
    const rect = this.drawCanvas.parentElement.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const newW = Math.round(rect.width);
    const newH = Math.round(rect.height);
    if (Math.abs(newW - this.width) < 2 && Math.abs(newH - this.height) < 2) return;

    // Snapshot existing drawing so toolbar/orientation resize never erases the child's strokes
    let snapshot = null;
    if (this.drawCanvas.width > 0 && this.drawCanvas.height > 0) {
      snapshot = document.createElement('canvas');
      snapshot.width = this.drawCanvas.width;
      snapshot.height = this.drawCanvas.height;
      snapshot.getContext('2d').drawImage(this.drawCanvas, 0, 0);
    }

    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = newW;
    this.height = newH;

    [this.guideCanvas, this.drawCanvas, this.confettiCanvas].forEach((c) => {
      c.width = Math.round(this.width * this.dpr);
      c.height = Math.round(this.height * this.dpr);
    });

    this.gCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.dCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.cCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    if (snapshot) {
      const oldSize = Math.min(snapshot.width, snapshot.height);
      const newSize = Math.min(this.width, this.height);
      if (oldSize > 0 && newSize > 0) {
        const sx = (snapshot.width - oldSize) / 2;
        const sy = (snapshot.height - oldSize) / 2;
        const dx = (this.width - newSize) / 2;
        const dy = (this.height - newSize) / 2;
        this.dCtx.drawImage(snapshot, sx, sy, oldSize, oldSize, dx, dy, newSize, newSize);
      }
    }

    this._prepareActiveWaypoints();
    this.renderGuide();
  }

  // Maps normalized [0..100] coordinates into a centered square on the board
  _toPx([nx, ny]) {
    const size = Math.min(this.width, this.height) * 0.92;
    const ox = (this.width - size) / 2;
    const oy = (this.height - size) / 2;
    return {
      x: ox + (nx / 100) * size,
      y: oy + (ny / 100) * size
    };
  }

  _brushSize() {
    return Math.max(18, Math.min(34, Math.min(this.width, this.height) * 0.055));
  }

  setColor(color) {
    this.color = color;
  }

  setSpeed(speed) {
    this.speed = speed;
  }

  setFreeDraw(enabled) {
    this.freeDraw = enabled;
    this.clearDrawing();
    this.renderGuide();
  }

  loadItem(item) {
    this.stopDemo();
    this.item = item;
    this.currentStrokeIdx = 0;
    this.completed = false;
    this.clearDrawing();
    this._prepareActiveWaypoints();
    this.renderGuide();
  }

  clearDrawing() {
    this.dCtx.clearRect(0, 0, this.width, this.height);
    if (!this.freeDraw && this.item) {
      this.currentStrokeIdx = 0;
      this.shapeCoveredSet.clear();
      this.shapeStrokeCount = 0;
      this.completed = false;
      this._prepareActiveWaypoints();
      this.renderGuide();
    }
  }

  _prepareActiveWaypoints() {
    this.coveredSet.clear();
    if (!this.item || this.currentStrokeIdx >= this.item.strokes.length) {
      this.activeWaypoints = [];
      return;
    }
    const pxPts = this.item.strokes[this.currentStrokeIdx].map((p) => this._toPx(p));
    this.activeWaypoints = samplePolyline(pxPts, 10);
  }

  _startPulseLoop() {
    const tick = () => {
      if (!this.freeDraw && this.item && !this.completed && !this.demoAnimId) {
        this.renderGuide(performance.now());
      }
      this.pulseAnimId = requestAnimationFrame(tick);
    };
    this.pulseAnimId = requestAnimationFrame(tick);
  }

  renderGuide(now = 0, demoState = null) {
    const ctx = this.gCtx;
    ctx.clearRect(0, 0, this.width, this.height);

    if (this.freeDraw || !this.item) return;

    const strokes = this.item.strokes;
    const brush = this._brushSize();

    // Draw each stroke in order
    strokes.forEach((stroke, idx) => {
      const pts = stroke.map((p) => this._toPx(p));
      if (pts.length < 2) return;

      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (idx < this.currentStrokeIdx || this.completed) {
        // Completed stroke: soft mint highlight
        ctx.strokeStyle = 'rgba(67, 198, 122, 0.28)';
        ctx.lineWidth = brush * 1.15;
        this._strokePath(ctx, pts);
      } else if (idx === this.currentStrokeIdx) {
        // Current active stroke: soft track + non-overlapping evenly spaced dots
        ctx.strokeStyle = 'rgba(255, 159, 28, 0.16)';
        ctx.lineWidth = brush * 1.25;
        this._strokePath(ctx, pts);

        this._drawDottedGuide(ctx, pts, brush);

        // Pulsing Start Dot
        const start = pts[0];
        const pulse = 1 + 0.16 * Math.sin(now * 0.006);
        const dotR = brush * 0.58 * pulse;

        ctx.fillStyle = 'rgba(67, 198, 122, 0.25)';
        ctx.beginPath();
        ctx.arc(start.x, start.y, dotR * 1.45, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#43C67A';
        ctx.beginPath();
        ctx.arc(start.x, start.y, dotR, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = `700 ${Math.round(dotR * 1.1)}px Fredoka, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(idx + 1), start.x, start.y + 1);
      } else {
        // Upcoming stroke: faint ghost
        ctx.strokeStyle = 'rgba(207, 195, 176, 0.35)';
        ctx.lineWidth = brush * 0.9;
        this._strokePath(ctx, pts);
      }
      ctx.restore();
    });

    // Optional Demo Trail & Finger/Pencil
    if (demoState) {
      const { pos, trail } = demoState;
      if (trail && trail.length > 1) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = 'rgba(255, 138, 91, 0.55)';
        ctx.lineWidth = brush * 0.9;
        this._strokePath(ctx, trail);
        ctx.restore();
      }
      if (pos) {
        ctx.save();
        ctx.font = `${Math.round(brush * 1.9)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('👆', pos.x, pos.y + brush * 0.5);
        ctx.restore();
      }
    }
  }

  _strokePath(ctx, pts) {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.stroke();
  }

  _drawDottedGuide(ctx, pts, brush) {
    const step = Math.max(14, brush * 0.72);
    const minGap = step * 0.78;
    const dotR = Math.max(2.6, brush * 0.14);
    const sampled = samplePolyline(pts, step);
    const placed = [];

    ctx.fillStyle = '#BFB29E';
    for (const p of sampled) {
      if (placed.some((q) => dist(p, q) < minGap)) continue;
      placed.push(p);
      ctx.beginPath();
      ctx.arc(p.x, p.y, dotR, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _getPointerPos(e) {
    const rect = this.drawCanvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  }

  _onDown(e) {
    if (this.completed && !this.freeDraw) return;
    this.stopDemo();
    e.preventDefault();
    try {
      this.drawCanvas.setPointerCapture(e.pointerId);
    } catch {}

    // Snapshot canvas before this stroke so a wrong stroke can be auto-erased cleanly
    if (!this.freeDraw && this.drawCanvas.width > 0 && this.drawCanvas.height > 0) {
      this.preStrokeSnapshot = document.createElement('canvas');
      this.preStrokeSnapshot.width = this.drawCanvas.width;
      this.preStrokeSnapshot.height = this.drawCanvas.height;
      this.preStrokeSnapshot.getContext('2d').drawImage(this.drawCanvas, 0, 0);
    }
    this.coveredSet.clear();
    this.totalStrokeSamples = 0;
    this.onPathSamples = 0;
    this.farOffSamples = 0;

    this.isDrawing = true;
    const pos = this._getPointerPos(e);
    this.strokeStartPos = pos;
    this.lastPoint = pos;

    // Draw initial dot
    this._drawSegment(pos, pos);
    this._checkCoverage(pos);
  }

  _onMove(e) {
    if (!this.isDrawing) return;
    e.preventDefault();
    const pos = this._getPointerPos(e);
    this._drawSegment(this.lastPoint, pos);
    this.lastPoint = pos;
    this._checkCoverage(pos);
  }

  _onUp(e) {
    if (!this.isDrawing) return;
    this.isDrawing = false;
    this.lastPoint = null;
    this._evaluateStrokeCompletion();
    this.strokeStartPos = null;
  }

  _drawSegment(from, to) {
    const ctx = this.dCtx;
    const brush = this._brushSize();
    let strokeColor = this.color;

    if (this.color === 'rainbow') {
      this.rainbowHue = (this.rainbowHue + 4) % 360;
      strokeColor = `hsl(${this.rainbowHue}, 88%, 55%)`;
    }

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Base crayon wax stroke (slightly translucent so grain shows)
    ctx.globalAlpha = 0.72;
    ctx.lineWidth = brush;
    ctx.strokeStyle = strokeColor;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();

    // Wax grain / paper tooth texture like iPad Notes Crayon
    const segDist = dist(from, to);
    const steps = Math.max(1, Math.ceil(segDist / 3));
    ctx.fillStyle = strokeColor;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const cx = from.x + (to.x - from.x) * t;
      const cy = from.y + (to.y - from.y) * t;
      for (let g = 0; g < 6; g++) {
        const angle = Math.random() * Math.PI * 2;
        const radius = Math.random() * (brush * 0.48);
        const gx = cx + Math.cos(angle) * radius;
        const gy = cy + Math.sin(angle) * radius;
        const dotSize = 1.4 + Math.random() * 2.4;
        ctx.globalAlpha = 0.25 + Math.random() * 0.45;
        ctx.beginPath();
        ctx.arc(gx, gy, dotSize, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  _checkCoverage(pos) {
    if (this.freeDraw || this.completed || !this.activeWaypoints.length) return;
    const size = Math.min(this.width, this.height);
    const hitRadius = size * 0.085;
    const offPathRadius = size * 0.105;
    const farOffRadius = size * 0.16;

    let minDist = Infinity;
    this.activeWaypoints.forEach((wp, idx) => {
      const d = dist(pos, wp);
      if (d < minDist) minDist = d;
      if (!this.coveredSet.has(idx) && d <= hitRadius) {
        this.coveredSet.add(idx);
      }
    });

    this.totalStrokeSamples += 1;
    if (minDist <= offPathRadius) this.onPathSamples += 1;
    if (minDist > farOffRadius) this.farOffSamples += 1;
  }

  _restorePreStroke() {
    this.dCtx.clearRect(0, 0, this.width, this.height);
    if (this.preStrokeSnapshot) {
      this.dCtx.save();
      this.dCtx.setTransform(1, 0, 0, 1, 0, 0);
      this.dCtx.drawImage(this.preStrokeSnapshot, 0, 0);
      this.dCtx.restore();
    }
    this.coveredSet.clear();
    this.totalStrokeSamples = 0;
    this.onPathSamples = 0;
    this.farOffSamples = 0;
    this.strokeStartPos = null;
  }

  _evaluateStrokeCompletion() {
    if (this.freeDraw || this.completed || !this.item || !this.activeWaypoints.length) return;

    const coverageRatio = this.coveredSet.size / this.activeWaypoints.length;
    const onPathRatio = this.totalStrokeSamples > 0 ? this.onPathSamples / this.totalStrokeSamples : 0;
    const maxStrokes = this.item.maxStrokes || 1;

    // Multi-stroke freedom for shapes (e.g. Square 1-4 strokes, Triangle 1-3 strokes)
    if (this.item.strokes.length === 1 && maxStrokes > 1) {
      if (onPathRatio >= 0.95 && this.farOffSamples === 0 && this.coveredSet.size >= 3) {
        this.coveredSet.forEach((idx) => this.shapeCoveredSet.add(idx));
        this.shapeStrokeCount += 1;
        this.preStrokeSnapshot = null;

        const totalRatio = this.shapeCoveredSet.size / this.activeWaypoints.length;
        if (totalRatio >= 0.94) {
          this.completed = true;
          this.renderGuide();
          this.launchConfetti();
          if (this.onAllComplete) this.onAllComplete();
        } else if (this.shapeStrokeCount >= maxStrokes) {
          // Exceeded allowed stroke count without finishing: reset cleanly
          this.clearDrawing();
          if (this.onStrokeWrong) this.onStrokeWrong();
        } else if (this.onStrokeComplete) {
          this.onStrokeComplete(this.currentStrokeIdx);
        }
      } else if (this.totalStrokeSamples > 0) {
        this._restorePreStroke();
        if (this.onStrokeWrong) this.onStrokeWrong();
      }
      return;
    }

    const isShape = Boolean(this.item.id && this.item.id.startsWith('shp-'));
    const size = Math.min(this.width, this.height);
    const startRadius = size * 0.13;
    const startedAtStart = isShape || (
      this.strokeStartPos != null &&
      dist(this.strokeStartPos, this.activeWaypoints[0]) <= startRadius
    );

    if (startedAtStart && coverageRatio >= 0.85 && onPathRatio >= 0.95 && this.farOffSamples === 0) {
      this.preStrokeSnapshot = null;
      this.currentStrokeIdx += 1;
      if (this.currentStrokeIdx >= this.item.strokes.length) {
        this.completed = true;
        this.renderGuide();
        this.launchConfetti();
        if (this.onAllComplete) this.onAllComplete();
      } else {
        this._prepareActiveWaypoints();
        this.renderGuide();
        if (this.onStrokeComplete) this.onStrokeComplete(this.currentStrokeIdx);
      }
    } else if (this.totalStrokeSamples > 0) {
      // Wrong or scribbled stroke: auto-erase it immediately
      this._restorePreStroke();
      if (this.onStrokeWrong) this.onStrokeWrong();
    }
  }

  stopDemo() {
    if (this.demoAnimId) {
      cancelAnimationFrame(this.demoAnimId);
      this.demoAnimId = null;
      this.renderGuide();
    }
  }

  playDemo(onStrokeStart = null, onStrokeProgress = null) {
    if (this.freeDraw || !this.item) return;
    this.stopDemo();

    const strokes = this.item.strokes;
    if (!strokes.length) return;

    let strokeIdx = 0;
    let pts = samplePolyline(strokes[strokeIdx].map((p) => this._toPx(p)), 2);

    const speedMap = {
      slow: { factor: 0.15, minPx: 65 },
      normal: { factor: 0.24, minPx: 100 },
      fast: { factor: 0.38, minPx: 160 }
    };
    const cfg = speedMap[this.speed] || speedMap.slow;
    const speakDelayMs = 650;
    const preDrawMs = 1000;

    // Time-based animation (ms) so 120Hz iPad ProMotion & 60Hz PC run at the exact same pace
    const boardSize = Math.min(this.width, this.height);
    const pxPerSec = Math.max(cfg.minPx, boardSize * cfg.factor);
    const stepMs = (2 / pxPerSec) * 1000;

    let phase = 'preDraw'; // 'speakDelay' -> 'preDraw' -> 'drawing'
    let phaseStart = performance.now();
    let lastAdvance = phaseStart;
    let ptIdx = 0;

    if (onStrokeStart) onStrokeStart(strokeIdx);
    if (onStrokeProgress) onStrokeProgress(strokeIdx, 0);

    const step = (now) => {
      if (phase === 'speakDelay') {
        this.renderGuide(now, { pos: pts[0], trail: [] });
        if (now - phaseStart >= speakDelayMs) {
          phase = 'preDraw';
          phaseStart = now;
          if (onStrokeStart) onStrokeStart(strokeIdx);
          if (onStrokeProgress) onStrokeProgress(strokeIdx, 0);
        }
        this.demoAnimId = requestAnimationFrame(step);
        return;
      }

      if (phase === 'preDraw') {
        this.renderGuide(now, { pos: pts[0], trail: [] });
        if (now - phaseStart >= preDrawMs) {
          phase = 'drawing';
          lastAdvance = now;
          ptIdx = 1;
        }
        this.demoAnimId = requestAnimationFrame(step);
        return;
      }

      const elapsed = now - lastAdvance;
      const advanceCount = Math.floor(elapsed / stepMs);
      if (advanceCount > 0) {
        ptIdx = Math.min(pts.length, ptIdx + advanceCount);
        lastAdvance += advanceCount * stepMs;
      }

      if (ptIdx >= pts.length) {
        strokeIdx += 1;
        if (strokeIdx >= strokes.length) {
          this.demoAnimId = null;
          this.renderGuide();
          return;
        }
        pts = samplePolyline(strokes[strokeIdx].map((p) => this._toPx(p)), 2);
        ptIdx = 0;
        phase = 'speakDelay';
        phaseStart = now;
        this.demoAnimId = requestAnimationFrame(step);
        return;
      }

      const progress = pts.length > 1 ? ptIdx / (pts.length - 1) : 1;
      if (onStrokeProgress) onStrokeProgress(strokeIdx, progress);

      this.renderGuide(now, {
        pos: pts[ptIdx],
        trail: pts.slice(0, ptIdx + 1)
      });
      this.demoAnimId = requestAnimationFrame(step);
    };
    this.demoAnimId = requestAnimationFrame(step);
  }

  launchConfetti() {
    if (this.confettiAnimId) cancelAnimationFrame(this.confettiAnimId);
    const colors = ['#FF595E', '#FFCA3A', '#8AC926', '#1982C4', '#6A4C93', '#FF70A6'];
    const particles = Array.from({ length: 55 }, () => ({
      x: this.width * (0.2 + Math.random() * 0.6),
      y: this.height * 0.45,
      vx: (Math.random() - 0.5) * 12,
      vy: -Math.random() * 11 - 4,
      size: 7 + Math.random() * 8,
      color: colors[Math.floor(Math.random() * colors.length)],
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.25
    }));

    let frame = 0;
    const animate = () => {
      const ctx = this.cCtx;
      ctx.clearRect(0, 0, this.width, this.height);
      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.35;
        p.rot += p.vRot;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
        ctx.restore();
      });
      frame += 1;
      if (frame < 75) {
        this.confettiAnimId = requestAnimationFrame(animate);
      } else {
        ctx.clearRect(0, 0, this.width, this.height);
        this.confettiAnimId = null;
      }
    };
    this.confettiAnimId = requestAnimationFrame(animate);
  }
}
