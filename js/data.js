// Normalized 0-100 coordinate stroke data for Little Writing
// Each item has: id, display, label, speakText, lang, emoji, strokes: [ [[x,y], ...], ... ]

function makeCirclePoints(cx, cy, r, steps = 28, startAngle = -Math.PI / 2) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const a = startAngle + (i / steps) * Math.PI * 2;
    pts.push([Math.round(cx + r * Math.cos(a)), Math.round(cy + r * Math.sin(a))]);
  }
  return pts;
}

function makeOvalPoints(cx, cy, rx, ry, steps = 28, startAngle = -Math.PI / 2) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const a = startAngle + (i / steps) * Math.PI * 2;
    pts.push([Math.round(cx + rx * Math.cos(a)), Math.round(cy + ry * Math.sin(a))]);
  }
  return pts;
}

function makeArcPoints(cx, cy, rx, ry, startDeg, endDeg, steps = 16) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const deg = startDeg + (i / steps) * (endDeg - startDeg);
    const rad = (deg * Math.PI) / 180;
    pts.push([Math.round(cx + rx * Math.cos(rad)), Math.round(cy + ry * Math.sin(rad))]);
  }
  return pts;
}

function makeStarPoints(cx, cy, outerR, innerR) {
  const pts = [];
  for (let i = 0; i <= 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push([Math.round(cx + r * Math.cos(angle)), Math.round(cy + r * Math.sin(angle))]);
  }
  return pts;
}

function makeHeartPoints(cx, cy, scale = 1) {
  const pts = [];
  const steps = 32;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const x = 16 * Math.pow(Math.sin(t), 3);
    const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    pts.push([Math.round(cx + x * 1.9 * scale), Math.round(cy + y * 1.9 * scale)]);
  }
  return pts;
}

const UPPER_ABC = [
  { ch: 'A', strokes: [[[50, 18], [24, 82]], [[50, 18], [76, 82]], [[33, 58], [67, 58]]] },
  { ch: 'B', strokes: [[[28, 18], [28, 82]], [[28, 18], [56, 18], ...makeArcPoints(56, 34, 16, 16, -90, 90, 10), [28, 50], [58, 50], ...makeArcPoints(58, 66, 18, 16, -90, 90, 10), [28, 82]]] },
  { ch: 'C', strokes: [makeArcPoints(54, 50, 28, 32, -45, -315, 22)] },
  { ch: 'D', strokes: [[[28, 18], [28, 82]], [[28, 18], [48, 18], ...makeArcPoints(48, 50, 28, 32, -90, 90, 16), [28, 82]]] },
  { ch: 'E', strokes: [[[28, 18], [28, 82]], [[28, 18], [72, 18]], [[28, 50], [64, 50]], [[28, 82], [72, 82]]] },
  { ch: 'F', strokes: [[[30, 18], [30, 82]], [[30, 18], [74, 18]], [[30, 50], [64, 50]]] },
  { ch: 'G', strokes: [[...makeArcPoints(52, 50, 28, 32, -45, -355, 22), [56, 53], [78, 53], [78, 80]]] },
  { ch: 'H', strokes: [[[26, 18], [26, 82]], [[74, 18], [74, 82]], [[26, 50], [74, 50]]] },
  { ch: 'I', strokes: [[[32, 18], [68, 18]], [[50, 18], [50, 82]], [[32, 82], [68, 82]]] },
  { ch: 'J', strokes: [[[64, 18], [64, 62], ...makeArcPoints(46, 62, 18, 18, 0, 175, 12)]] },
  { ch: 'K', strokes: [[[28, 18], [28, 82]], [[72, 18], [28, 52]], [[34, 48], [74, 82]]] },
  { ch: 'L', strokes: [[[30, 18], [30, 82], [74, 82]]] },
  { ch: 'M', strokes: [[[22, 18], [22, 82]], [[22, 18], [50, 56]], [[78, 18], [50, 56]], [[78, 18], [78, 82]]] },
  { ch: 'N', strokes: [[[26, 82], [26, 18]], [[26, 18], [74, 82]], [[74, 82], [74, 18]]] },
  { ch: 'O', strokes: [makeOvalPoints(50, 50, 26, 32, 24)] },
  { ch: 'P', strokes: [[[30, 18], [30, 82]], [[30, 18], [56, 18], ...makeArcPoints(56, 35, 18, 17, -90, 90, 12), [30, 52]]] },
  { ch: 'Q', strokes: [makeOvalPoints(48, 48, 25, 30, 24), [[54, 62], [78, 84]]] },
  { ch: 'R', strokes: [[[28, 18], [28, 82]], [[28, 18], [56, 18], ...makeArcPoints(56, 34, 18, 16, -90, 90, 12), [28, 50], [48, 50], [74, 82]]] },
  { ch: 'S', strokes: [[...makeArcPoints(50, 34, 22, 16, -30, -255, 14), ...makeArcPoints(50, 66, 22, 16, -90, 150, 14)]] },
  { ch: 'T', strokes: [[[22, 18], [78, 18]], [[50, 18], [50, 82]]] },
  { ch: 'U', strokes: [[[26, 18], [26, 58], ...makeArcPoints(50, 58, 24, 24, 180, 0, 14), [74, 18]]] },
  { ch: 'V', strokes: [[[24, 18], [50, 82], [76, 18]]] },
  { ch: 'W', strokes: [[[16, 18], [33, 82], [50, 42], [67, 82], [84, 18]]] },
  { ch: 'X', strokes: [[[24, 18], [76, 82]], [[76, 18], [24, 82]]] },
  { ch: 'Y', strokes: [[[24, 18], [50, 50]], [[76, 18], [50, 50]], [[50, 50], [50, 82]]] },
  { ch: 'Z', strokes: [[[24, 20], [76, 20], [24, 80], [76, 80]]] }
];

const LOWER_ABC = [
  { ch: 'a', strokes: [[...makeArcPoints(48, 58, 18, 18, 0, -360, 20), [66, 40], [66, 76]]] },
  { ch: 'b', strokes: [[[32, 18], [32, 78], [32, 50], [46, 42], ...makeArcPoints(50, 60, 18, 18, -90, 120, 16), [32, 74]]] },
  { ch: 'c', strokes: [makeArcPoints(52, 58, 20, 20, -40, -320, 20)] },
  { ch: 'd', strokes: [[...makeArcPoints(48, 60, 18, 18, 0, -360, 20), [66, 18], [66, 78]]] },
  { ch: 'e', strokes: [[[32, 58], [70, 58], ...makeArcPoints(50, 58, 20, 20, 0, -315, 20)]] },
  { ch: 'f', strokes: [[...makeArcPoints(58, 32, 14, 14, -20, -180, 10), [44, 82]], [[32, 48], [62, 48]]] },
  { ch: 'g', strokes: [[...makeArcPoints(50, 50, 18, 18, 0, -360, 20), [68, 72], ...makeArcPoints(50, 72, 18, 14, 0, 160, 12)]] },
  { ch: 'h', strokes: [[[32, 18], [32, 78], [32, 54], ...makeArcPoints(50, 54, 18, 16, 180, 360, 12), [68, 78]]] },
  { ch: 'i', strokes: [[[50, 42], [50, 78]], [[50, 24], [50, 28]]] },
  { ch: 'j', strokes: [[[56, 40], [56, 74], ...makeArcPoints(40, 74, 16, 14, 0, 165, 12)], [[56, 22], [56, 26]]] },
  { ch: 'k', strokes: [[[32, 18], [32, 78]], [[66, 42], [32, 60]], [[42, 56], [68, 78]]] },
  { ch: 'l', strokes: [[[50, 18], [50, 78]]] },
  { ch: 'm', strokes: [[[22, 42], [22, 78], [22, 52], ...makeArcPoints(36, 52, 14, 14, 180, 360, 10), [50, 78], [50, 52], ...makeArcPoints(64, 52, 14, 14, 180, 360, 10), [78, 78]]] },
  { ch: 'n', strokes: [[[32, 42], [32, 78], [32, 54], ...makeArcPoints(50, 54, 18, 16, 180, 360, 12), [68, 78]]] },
  { ch: 'o', strokes: [makeCirclePoints(50, 58, 20, 22)] },
  { ch: 'p', strokes: [[[32, 38], [32, 86], [32, 44], [48, 38], ...makeArcPoints(50, 56, 18, 17, -90, 110, 16), [32, 68]]] },
  { ch: 'q', strokes: [[...makeArcPoints(48, 54, 18, 18, 0, -360, 20), [66, 86], [78, 74]]] },
  { ch: 'r', strokes: [[[34, 42], [34, 78], [34, 54], ...makeArcPoints(52, 54, 18, 14, 180, 315, 10)]] },
  { ch: 's', strokes: [[...makeArcPoints(50, 48, 16, 12, -25, -255, 12), ...makeArcPoints(50, 70, 16, 12, -90, 150, 12)]] },
  { ch: 't', strokes: [[[34, 42], [64, 42]], [[48, 22], [48, 70], ...makeArcPoints(58, 70, 10, 10, 180, 30, 10)]] },
  { ch: 'u', strokes: [[[32, 42], [32, 62], ...makeArcPoints(50, 62, 18, 16, 180, 0, 12), [68, 42], [68, 78]]] },
  { ch: 'v', strokes: [[[30, 42], [50, 78], [70, 42]]] },
  { ch: 'w', strokes: [[[22, 42], [36, 78], [50, 52], [64, 78], [78, 42]]] },
  { ch: 'x', strokes: [[[30, 42], [70, 78]], [[70, 42], [30, 78]]] },
  { ch: 'y', strokes: [[[30, 40], [50, 66]], [[70, 40], [36, 86]]] },
  { ch: 'z', strokes: [[[30, 42], [70, 42], [30, 78], [70, 78]]] }
];

const ABC_UPPER_ITEMS = UPPER_ABC.map((up) => ({
  id: `abc-${up.ch}`,
  display: up.ch,
  label: `Big ${up.ch}`,
  speakText: up.ch,
  emoji: '🔤',
  strokes: up.strokes
}));

const ABC_LOWER_ITEMS = LOWER_ABC.map((lo) => ({
  id: `abc-${lo.ch}-low`,
  display: lo.ch,
  label: `Small ${lo.ch}`,
  speakText: lo.ch,
  emoji: '🔡',
  strokes: lo.strokes
}));

export const CATEGORIES = [
  {
    id: 'strokes',
    name: '笔画',
    subtitle: 'Strokes',
    icon: '🖌️',
    color: '#FF8A5B',
    bg: '#FFEFE5',
    lang: 'zh-CN',
    items: [
      { id: 'stk-heng', display: '一', label: '横 · héng', speakText: '横', emoji: '➡️', strokeNames: ['横'], strokes: [[[18, 50], [82, 50]]] },
      { id: 'stk-shu', display: '丨', label: '竖 · shù', speakText: '竖', emoji: '⬇️', strokeNames: ['竖'], strokes: [[[50, 18], [50, 82]]] },
      {
        id: 'stk-pie',
        display: '丿',
        label: '撇 · piě',
        speakText: '撇',
        emoji: '↙️',
        strokeNames: ['撇'],
        strokes: [[[64, 20], [56, 46], [42, 66], [24, 82]]]
      },
      { id: 'stk-na', display: '㇏', label: '捺 · nà', speakText: '捺', emoji: '↘️', strokeNames: ['捺'], strokes: [[[24, 24], [42, 46], [62, 68], [82, 80]]] },
      { id: 'stk-dian', display: '丶', label: '点 · diǎn', speakText: '点', emoji: '💧', strokeNames: ['点'], strokes: [[[42, 34], [58, 62]]] },
      { id: 'stk-ti', display: '㇀', label: '提 · tí', speakText: '提', emoji: '↗️', strokeNames: ['提'], strokes: [[[24, 70], [76, 36]]] },
      { id: 'stk-hengzhe', display: '┐', label: '横折 · héng zhé', speakText: '横折', emoji: '⤵️', strokeNames: ['横折'], strokes: [[[24, 28], [72, 28], [72, 78]]] },
      { id: 'stk-shugou', display: '亅', label: '竖钩 · shù gōu', speakText: '竖钩', emoji: '🪝', strokeNames: ['竖钩'], strokes: [[[54, 18], [54, 80], [38, 68]]] },
      { id: 'stk-shuwangou', display: '乚', label: '竖弯钩 · shù wān gōu', speakText: '竖弯钩', emoji: '↪️', strokeNames: ['竖弯钩'], strokes: [[[28, 22], [28, 68], [36, 76], [74, 76], [74, 58]]] },
      { id: 'stk-xiegou', display: '㇂', label: '斜钩 · xié gōu', speakText: '斜钩', emoji: '🏹', strokeNames: ['斜钩'], strokes: [[[34, 20], [46, 50], [64, 74], [76, 80], [78, 60]]] }
    ]
  },
  {
    id: 'chinese',
    name: '字',
    subtitle: 'Chinese',
    icon: '🐼',
    color: '#FF7062',
    bg: '#FFE8E5',
    lang: 'zh-CN',
    items: [
      { id: 'zh-yi', display: '一', label: 'yī · One', speakText: '一', emoji: '1️⃣', strokeNames: ['横'], strokes: [[[20, 50], [80, 50]]] },
      { id: 'zh-er', display: '二', label: 'èr · Two', speakText: '二', emoji: '2️⃣', strokeNames: ['横', '横'], strokes: [[[26, 36], [74, 36]], [[18, 66], [82, 66]]] },
      { id: 'zh-san', display: '三', label: 'sān · Three', speakText: '三', emoji: '3️⃣', strokeNames: ['横', '横', '横'], strokes: [[[26, 28], [74, 28]], [[30, 50], [70, 50]], [[18, 72], [82, 72]]] },
      { id: 'zh-shi', display: '十', label: 'shí · Ten', speakText: '十', emoji: '🔟', strokeNames: ['横', '竖'], strokes: [[[18, 50], [82, 50]], [[50, 18], [50, 82]]] },
      { id: 'zh-ren', display: '人', label: 'rén · Person', speakText: '人', emoji: '🧑', strokeNames: ['撇', '捺'], strokes: [[[50, 20], [45, 45], [34, 65], [20, 80]], [[47, 45], [62, 64], [80, 80]]] },
      { id: 'zh-da', display: '大', label: 'dà · Big', speakText: '大', emoji: '🐘', strokeNames: ['横', '撇', '捺'], strokes: [[[20, 42], [80, 42]], [[50, 18], [46, 48], [34, 68], [20, 82]], [[50, 46], [64, 66], [82, 82]]] },
      { id: 'zh-xiao', display: '小', label: 'xiǎo · Small', speakText: '小', emoji: '🐣', strokeNames: ['竖钩', '点', '点'], strokes: [[[50, 20], [50, 80], [42, 74]], [[30, 42], [20, 64]], [[70, 42], [80, 64]]] },
      { id: 'zh-kou', display: '口', label: 'kǒu · Mouth', speakText: '口', emoji: '👄', strokeNames: ['竖', '横折', '横'], strokes: [[[24, 24], [24, 76]], [[24, 24], [76, 24], [76, 76]], [[24, 76], [76, 76]]] },
      { id: 'zh-ri', display: '日', label: 'rì · Sun', speakText: '日', emoji: '☀️', strokeNames: ['竖', '横折', '横', '横'], strokes: [[[28, 20], [28, 80]], [[28, 20], [72, 20], [72, 80]], [[28, 50], [72, 50]], [[28, 80], [72, 80]]] },
      { id: 'zh-yue', display: '月', label: 'yuè · Moon', speakText: '月', emoji: '🌙', strokeNames: ['撇', '横折钩', '横', '横'], strokes: [[[32, 20], [32, 56], [26, 74], [20, 82]], [[32, 20], [68, 20], [68, 80], [60, 74]], [[32, 42], [68, 42]], [[32, 60], [68, 60]]] },
      { id: 'zh-shan', display: '山', label: 'shān · Mountain', speakText: '山', emoji: '⛰️', strokeNames: ['竖', '竖折', '竖'], strokes: [[[50, 20], [50, 76]], [[24, 40], [24, 76], [76, 76]], [[76, 38], [76, 80]]] },
      { id: 'zh-shui', display: '水', label: 'shuǐ · Water', speakText: '水', emoji: '💧', strokeNames: ['竖钩', '横撇', '撇', '捺'], strokes: [[[50, 18], [50, 82], [42, 74]], [[20, 44], [38, 44], [22, 72]], [[76, 34], [58, 48]], [[54, 48], [82, 76]]] },
      { id: 'zh-huo', display: '火', label: 'huǒ · Fire', speakText: '火', emoji: '🔥', strokeNames: ['点', '撇', '撇', '捺'], strokes: [[[26, 36], [32, 50]], [[74, 34], [60, 48]], [[50, 18], [46, 50], [34, 70], [20, 82]], [[48, 50], [64, 68], [82, 82]]] },
      { id: 'zh-mu', display: '木', label: 'mù · Tree', speakText: '木', emoji: '🌳', strokeNames: ['横', '竖', '撇', '捺'], strokes: [[[20, 40], [80, 40]], [[50, 18], [50, 82]], [[50, 40], [34, 62], [20, 78]], [[50, 40], [66, 62], [80, 78]]] },
      { id: 'zh-tian', display: '天', label: 'tiān · Sky', speakText: '天', emoji: '☁️', strokeNames: ['横', '横', '撇', '捺'], strokes: [[[26, 26], [74, 26]], [[20, 48], [80, 48]], [[50, 26], [46, 52], [34, 70], [20, 82]], [[48, 50], [64, 68], [82, 82]]] },
      { id: 'zh-xin', display: '心', label: 'xīn · Heart', speakText: '心', emoji: '❤️', strokeNames: ['点', '卧钩', '点', '点'], strokes: [[[22, 54], [18, 68]], [[34, 48], [38, 72], [54, 76], [70, 74], [74, 62]], [[50, 32], [56, 44]], [[76, 42], [84, 54]]] }
    ]
  },
  {
    id: 'abc',
    name: 'ABC',
    subtitle: 'English',
    icon: '🔤',
    color: '#4DA8FF',
    bg: '#E3F2FF',
    lang: 'en-US',
    items: ABC_UPPER_ITEMS,
    lowerItems: ABC_LOWER_ITEMS
  },
  {
    id: 'numbers',
    name: '123',
    subtitle: 'Numbers',
    icon: '🔢',
    color: '#43C67A',
    bg: '#E2FAEC',
    lang: 'en-US',
    items: [
      { id: 'num-0', display: '0', label: '0 · Zero', speakText: 'Zero', emoji: '🔢', strokes: [makeOvalPoints(50, 50, 24, 32, 24)] },
      { id: 'num-1', display: '1', label: '1 · One', speakText: 'One', emoji: '🔢', strokes: [[[38, 30], [52, 18], [52, 82]], [[34, 82], [70, 82]]] },
      { id: 'num-2', display: '2', label: '2 · Two', speakText: 'Two', emoji: '🔢', strokes: [[...makeArcPoints(50, 34, 22, 16, 195, 380, 14), [28, 82], [74, 82]]] },
      { id: 'num-3', display: '3', label: '3 · Three', speakText: 'Three', emoji: '🔢', strokes: [[...makeArcPoints(48, 34, 20, 16, 205, 450, 14), ...makeArcPoints(48, 66, 22, 16, -90, 155, 14)]] },
      { id: 'num-4', display: '4', label: '4 · Four', speakText: 'Four', emoji: '🔢', strokes: [[[58, 18], [24, 60], [76, 60]], [[62, 18], [62, 82]]] },
      { id: 'num-5', display: '5', label: '5 · Five', speakText: 'Five', emoji: '🔢', strokes: [[[32, 18], [30, 48], ...makeArcPoints(48, 64, 22, 18, -110, 145, 14)], [[32, 18], [72, 18]]] },
      { id: 'num-6', display: '6', label: '6 · Six', speakText: 'Six', emoji: '🔢', strokes: [[...makeArcPoints(52, 34, 20, 16, -30, -180, 10), [30, 64], ...makeArcPoints(50, 64, 20, 20, 180, -180, 20)]] },
      { id: 'num-7', display: '7', label: '7 · Seven', speakText: 'Seven', emoji: '🔢', strokes: [[[24, 18], [76, 18], [38, 82]]] },
      { id: 'num-8', display: '8', label: '8 · Eight', speakText: 'Eight', emoji: '🔢', strokes: [[...makeArcPoints(50, 34, 16, 16, -90, -270, 10), ...makeArcPoints(50, 66, 18, 16, -90, 270, 16), ...makeArcPoints(50, 34, 16, 16, 90, -90, 10)]] },
      { id: 'num-9', display: '9', label: '9 · Nine', speakText: 'Nine', emoji: '🔢', strokes: [[...makeArcPoints(48, 36, 18, 18, 0, -360, 20), [66, 66], [44, 82]]] },
      { id: 'num-10', display: '10', label: '10 · Ten', speakText: 'Ten', emoji: '🔢', strokes: [[[26, 28], [34, 18], [34, 82]], makeOvalPoints(66, 50, 18, 32, 22)] }
    ]
  },
  {
    id: 'shapes',
    name: 'Shapes',
    subtitle: 'Draw',
    icon: '⭐',
    color: '#A66CFF',
    bg: '#F2E8FF',
    lang: 'en-US',
    items: [
      {
        id: 'shp-circle',
        display: 'Circle',
        iconSvg: '<svg viewBox="0 0 40 40" width="28" height="28"><circle cx="20" cy="20" r="14" fill="#4DA8FF"/></svg>',
        label: 'Circle',
        speakText: 'Circle',
        maxStrokes: 1,
        strokes: [makeCirclePoints(50, 50, 32, 28)]
      },
      {
        id: 'shp-square',
        display: 'Square',
        iconSvg: '<svg viewBox="0 0 40 40" width="28" height="28"><rect x="7" y="7" width="26" height="26" rx="4" fill="#FF7062"/></svg>',
        label: 'Square',
        speakText: 'Square',
        maxStrokes: 4,
        strokes: [[[22, 22], [78, 22], [78, 78], [22, 78], [22, 22]]]
      },
      {
        id: 'shp-rectangle',
        display: 'Rectangle',
        iconSvg: '<svg viewBox="0 0 40 40" width="28" height="28"><rect x="4" y="10" width="32" height="20" rx="3" fill="#1982C4"/></svg>',
        label: 'Rectangle',
        speakText: 'Rectangle',
        maxStrokes: 4,
        strokes: [[[16, 28], [84, 28], [84, 72], [16, 72], [16, 28]]]
      },
      {
        id: 'shp-triangle',
        display: 'Triangle',
        iconSvg: '<svg viewBox="0 0 40 40" width="28" height="28"><polygon points="20,6 35,34 5,34" fill="#43C67A"/></svg>',
        label: 'Triangle',
        speakText: 'Triangle',
        maxStrokes: 3,
        strokes: [[[50, 18], [82, 78], [18, 78], [50, 18]]]
      },
      {
        id: 'shp-trapezium',
        display: 'Trapezium',
        iconSvg: '<svg viewBox="0 0 40 40" width="28" height="28"><polygon points="11,10 29,10 36,30 4,30" fill="#FF70A6"/></svg>',
        label: 'Trapezium',
        speakText: 'Trapezium',
        maxStrokes: 4,
        strokes: [[[32, 24], [68, 24], [84, 76], [16, 76], [32, 24]]]
      },
      {
        id: 'shp-star',
        display: 'Star',
        iconSvg: '<svg viewBox="0 0 40 40" width="28" height="28"><polygon points="20,4 24.5,14 35.5,15.2 27.2,22.8 29.6,34 20,28.2 10.4,34 12.8,22.8 4.5,15.2 15.5,14" fill="#FFCA3A"/></svg>',
        label: 'Star',
        speakText: 'Star',
        maxStrokes: 5,
        strokes: [[[50, 18], [30, 80], [82, 41], [18, 41], [70, 80], [50, 18]]]
      },
      {
        id: 'shp-heart',
        display: 'Heart',
        iconSvg: '<svg viewBox="0 0 40 40" width="28" height="28"><path d="M20 34 C20 34 6 24.5 6 14.5 C6 9.8 9.8 6 14.2 6 C16.9 6 19.1 7.4 20 9.4 C20.9 7.4 23.1 6 25.8 6 C30.2 6 34 9.8 34 14.5 C34 24.5 20 34 20 34 Z" fill="#FF595E"/></svg>',
        label: 'Heart',
        speakText: 'Heart',
        maxStrokes: 2,
        strokes: [makeHeartPoints(50, 52, 1)]
      },
      {
        id: 'shp-diamond',
        display: 'Diamond',
        iconSvg: '<svg viewBox="0 0 40 40" width="28" height="28"><polygon points="20,4 34,20 20,36 6,20" fill="#A66CFF"/></svg>',
        label: 'Diamond',
        speakText: 'Diamond',
        maxStrokes: 4,
        strokes: [[[50, 16], [80, 50], [50, 84], [20, 50], [50, 16]]]
      },
      {
        id: 'shp-oval',
        display: 'Oval',
        iconSvg: '<svg viewBox="0 0 40 40" width="28" height="28"><ellipse cx="20" cy="20" rx="11" ry="15" fill="#FF924C"/></svg>',
        label: 'Oval',
        speakText: 'Oval',
        maxStrokes: 1,
        strokes: [makeOvalPoints(50, 50, 24, 34, 26)]
      }
    ]
  }
];

export const CRAYON_COLORS = [
  { name: 'Red', hex: '#FF595E' },
  { name: 'Orange', hex: '#FF924C' },
  { name: 'Yellow', hex: '#FFCA3A' },
  { name: 'Green', hex: '#52B788' },
  { name: 'Blue', hex: '#1982C4' },
  { name: 'Purple', hex: '#8338EC' },
  { name: 'Pink', hex: '#FF70A6' },
  { name: 'Black', hex: '#222222' },
  { name: 'Rainbow', hex: 'rainbow' }
];
