// main.js — input, walking, dialogue, inventory, sound and saving for
// The Gullrock Light. Painting lives in paint.js, rules in logic.js,
// names and hotspots in story.js.

import { HOTSPOTS, ITEMS, INTRO, SCENE_NAMES, TITLE } from './story.js';
import { applyAction, combineItems, createState, examineItem, hintFor, objectiveFor } from './logic.js';
import { W, H, paintScene, paintHotspotGlow, paintItemIcon } from './paint.js';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
const live = document.getElementById('live');
const SAVE_KEY = 'gullrock-light-save-v1';
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let state = createState();
let mode = 'title'; // 'title' | 'play'
let wrenX = 660;
let facing = -1;
let walkTarget = null;
let pendingAction = null;
let dialogue = [];
let choices = null;
let selected = null;
let hoverSpot = null;
let focusIndex = -1;
let mouse = { x: -99, y: -99 };
let muted = false;
let elapsed = 0;
let winDismissed = false;
let savedNote = '';
let lastTime = performance.now();
let clock = 0;

const ENTRY_X = { shore: 660, cottage: 250, lamp: 430 };
const BUTTONS = [
  { id: 'hint', label: 'Hint (H)', x: 1012, y: 7, w: 78, h: 32 },
  { id: 'sound', label: 'Sound (M)', x: 1098, y: 7, w: 88, h: 32 },
  { id: 'reset', label: 'Reset', x: 1194, y: 7, w: 72, h: 32 },
];
const DIALOGUE_BOX = { x: 20, y: 548, w: 1240, h: 92 };
const INVENTORY_BOX = { x: 20, y: 648, w: 1240, h: 64 };
const SLOT = 76;

function spots() {
  return HOTSPOTS[state.scene];
}

function say(lines, newChoices = null) {
  dialogue = lines.slice();
  choices = newChoices;
  if (dialogue.length) live.textContent = `${dialogue[0].who}: ${dialogue[0].text}`;
}

function save() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ state, wrenX, muted, elapsed }));
    savedNote = 'Saved';
  } catch {
    savedNote = '';
  }
}

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const data = JSON.parse(raw);
    if (!data.state || !HOTSPOTS[data.state.scene]) return false;
    state = data.state;
    wrenX = data.wrenX ?? ENTRY_X[state.scene];
    muted = !!data.muted;
    elapsed = data.elapsed ?? 0;
    return state.clicks > 0;
  } catch {
    return false;
  }
}

const hasSave = loadSave();

function newGame() {
  state = createState();
  wrenX = ENTRY_X.shore;
  facing = -1;
  walkTarget = null;
  pendingAction = null;
  selected = null;
  elapsed = 0;
  winDismissed = false;
  mode = 'play';
  say(INTRO);
  save();
  playSound('door');
}

function continueGame() {
  mode = 'play';
  say([{ who: 'Wren', text: `Back to it. ${hintFor(state)}` }]);
  playSound('door');
}

// ---- sound: tiny WebAudio synth, no audio files ---------------------------
let audio = null;
function ensureAudio() {
  if (audio || muted) return;
  try {
    audio = new (window.AudioContext || window.webkitAudioContext)();
    // soft surf: filtered noise with a slow swell
    const len = audio.sampleRate * 2;
    const buffer = audio.createBuffer(1, len, audio.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    }
    const src = audio.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = audio.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    const gain = audio.createGain();
    gain.gain.value = 0.035;
    const lfo = audio.createOscillator();
    lfo.frequency.value = 0.09;
    const lfoGain = audio.createGain();
    lfoGain.gain.value = 0.018;
    lfo.connect(lfoGain).connect(gain.gain);
    src.connect(filter).connect(gain).connect(audio.destination);
    src.start();
    lfo.start();
  } catch {
    audio = null;
  }
}

function tone(freq, at, dur, type = 'sine', vol = 0.12) {
  if (!audio || muted) return;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  const t0 = audio.currentTime + at;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(audio.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function playSound(name) {
  ensureAudio();
  if (!audio || muted) return;
  if (audio.state === 'suspended') audio.resume();
  const seq = {
    click: [[660, 0, 0.08]],
    talk: [[392, 0, 0.12], [330, 0.1, 0.14]],
    pickup: [[523, 0, 0.12], [784, 0.09, 0.18]],
    unlock: [[220, 0, 0.1, 'square', 0.05], [440, 0.1, 0.16]],
    door: [[196, 0, 0.22, 'triangle', 0.1], [147, 0.08, 0.26, 'triangle', 0.08]],
    deny: [[174, 0, 0.18, 'triangle', 0.09]],
    hint: [[880, 0, 0.14], [1175, 0.1, 0.2]],
    page: [[520, 0, 0.07, 'triangle', 0.05], [610, 0.06, 0.09, 'triangle', 0.05]],
    meow: [[740, 0, 0.16, 'sawtooth', 0.03], [560, 0.12, 0.22, 'sawtooth', 0.03]],
    light: [[349, 0, 0.14], [523, 0.1, 0.2], [698, 0.2, 0.3]],
    clean: [[1047, 0, 0.1], [1319, 0.08, 0.12], [1568, 0.16, 0.18]],
    fit: [[262, 0, 0.12, 'square', 0.06], [392, 0.1, 0.16]],
    crank: [[196, 0, 0.14, 'square', 0.05], [233, 0.16, 0.14, 'square', 0.05], [294, 0.32, 0.24]],
    win: [[392, 0, 0.4], [523, 0.16, 0.4], [659, 0.32, 0.5], [784, 0.5, 0.9], [196, 0.5, 1.1, 'triangle', 0.16]],
  }[name] || [[660, 0, 0.08]];
  for (const [f, at, d, type, vol] of seq) tone(f, at, d, type, vol);
}

// ---- interaction ----------------------------------------------------------
function doAction(actionId, item = null) {
  const before = state.scene;
  const result = applyAction(state, actionId, item);
  state = result.state;
  selected = null;
  focusIndex = -1;
  if (result.sceneChanged || state.scene !== before) {
    wrenX = state.won && state.scene === 'shore' ? 760 : ENTRY_X[state.scene];
    facing = state.scene === 'cottage' ? 1 : -1;
    if (actionId === 'doorOut') { wrenX = 300; facing = 1; }
    if (actionId === 'stairsDown') { wrenX = 950; facing = -1; }
  }
  say(result.lines, result.choices || null);
  playSound(result.sound);
  save();
}

function interactWith(spot) {
  if (Math.abs(wrenX - spot.walkX) < 14) {
    doAction(spot.id, selected);
  } else {
    walkTarget = spot.walkX;
    pendingAction = { id: spot.id, item: selected };
    facing = spot.walkX >= wrenX ? 1 : -1;
  }
}

function advanceDialogue() {
  if (choices) return;
  dialogue.shift();
  playSound('click');
  if (dialogue.length) live.textContent = `${dialogue[0].who}: ${dialogue[0].text}`;
}

function choose(choice) {
  choices = null;
  dialogue = [];
  doAction(choice.id, null);
}

function clickInventory(index) {
  const item = state.inventory[index];
  if (!item) return;
  if (selected && selected !== item) {
    const result = combineItems(state, selected, item);
    if (result) {
      state = result.state;
      selected = null;
      say(result.lines);
      playSound(result.sound);
      save();
    } else {
      say([{ who: 'Wren', text: `The ${ITEMS[selected].short.toLowerCase()} and the ${ITEMS[item].short.toLowerCase()} have nothing to say to each other.` }]);
      playSound('deny');
      selected = item;
    }
    return;
  }
  if (selected === item) {
    selected = null;
    say(examineItem(state, item));
    playSound('page');
    return;
  }
  selected = item;
  playSound('click');
  live.textContent = `${ITEMS[item].name} selected. Click a hotspot to use it, or another item to combine.`;
}

function pressButton(id) {
  if (id === 'hint') {
    const result = applyAction(state, 'hint', null);
    state = result.state;
    say(result.lines);
    playSound('hint');
    save();
  } else if (id === 'sound') {
    muted = !muted;
    if (!muted) playSound('click');
    save();
  } else if (id === 'reset') {
    try { localStorage.removeItem(SAVE_KEY); } catch { /* private mode */ }
    newGame();
  }
}

function stagePos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (W / rect.width),
    y: (event.clientY - rect.top) * (H / rect.height),
  };
}

function spotAt(x, y) {
  return spots().find((s) => x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h) || null;
}

function choiceRects() {
  if (!choices) return [];
  return choices.map((choice, i) => ({
    choice,
    x: DIALOGUE_BOX.x + 26,
    y: DIALOGUE_BOX.y + 14 + i * 27,
    w: 760,
    h: 24,
  }));
}

const TITLE_BUTTONS = [
  { id: 'begin', label: hasSave ? 'Continue the night' : 'Begin the night', x: 470, y: 470, w: 340, h: 52 },
  ...(hasSave ? [{ id: 'fresh', label: 'Start over', x: 520, y: 536, w: 240, h: 40 }] : []),
];

canvas.addEventListener('pointermove', (event) => {
  mouse = stagePos(event);
  hoverSpot = mode === 'play' && !choices ? spotAt(mouse.x, mouse.y) : null;
  canvas.style.cursor = hoverSpot || mouse.y > DIALOGUE_BOX.y ? 'pointer' : 'default';
});

canvas.addEventListener('pointerdown', (event) => {
  ensureAudio();
  const { x, y } = stagePos(event);
  if (mode === 'title') {
    const btn = TITLE_BUTTONS.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
    if (btn) (btn.id === 'begin' && hasSave ? continueGame : newGame)();
    return;
  }
  if (state.won && !dialogue.length && !winDismissed) {
    if (x >= 470 && x <= 810 && y >= 500 && y <= 552) { newGame(); return; }
    if (x >= 540 && x <= 740 && y >= 562 && y <= 600) { winDismissed = true; return; }
    return;
  }
  const btn = BUTTONS.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
  if (btn) { pressButton(btn.id); return; }
  if (choices) {
    const hit = choiceRects().find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
    if (hit) choose(hit.choice);
    return;
  }
  if (y >= INVENTORY_BOX.y && y <= INVENTORY_BOX.y + INVENTORY_BOX.h) {
    const index = Math.floor((x - (INVENTORY_BOX.x + 104)) / SLOT);
    if (index >= 0 && index < state.inventory.length && x >= INVENTORY_BOX.x + 104) clickInventory(index);
    return;
  }
  if (dialogue.length && y >= DIALOGUE_BOX.y && y <= DIALOGUE_BOX.y + DIALOGUE_BOX.h) {
    advanceDialogue();
    return;
  }
  const spot = spotAt(x, y);
  if (spot) {
    dialogue = [];
    interactWith(spot);
    return;
  }
  if (y > 60 && y < DIALOGUE_BOX.y) {
    walkTarget = Math.min(1180, Math.max(90, x));
    pendingAction = null;
    facing = walkTarget >= wrenX ? 1 : -1;
  }
});

canvas.addEventListener('contextmenu', (event) => {
  event.preventDefault();
  const { x, y } = stagePos(event);
  if (y >= INVENTORY_BOX.y) {
    const index = Math.floor((x - (INVENTORY_BOX.x + 104)) / SLOT);
    const item = state.inventory[index];
    if (item) { say(examineItem(state, item)); playSound('page'); }
  }
});

window.addEventListener('keydown', (event) => {
  const key = event.key;
  if (mode === 'title') {
    if (key === 'Enter' || key === ' ') { event.preventDefault(); (hasSave ? continueGame : newGame)(); }
    return;
  }
  if (choices && ['1', '2', '3'].includes(key)) {
    const choice = choices[Number(key) - 1];
    if (choice) choose(choice);
    return;
  }
  if (key === 'Tab' || key === 'ArrowRight' || key === 'ArrowLeft') {
    event.preventDefault();
    const dir = key === 'ArrowLeft' || (key === 'Tab' && event.shiftKey) ? -1 : 1;
    focusIndex = (focusIndex + dir + spots().length) % spots().length;
    hoverSpot = spots()[focusIndex];
    live.textContent = hoverSpot.label;
    return;
  }
  if ((key === 'Enter' || key === ' ') && focusIndex >= 0 && !dialogue.length) {
    event.preventDefault();
    interactWith(spots()[focusIndex]);
    return;
  }
  if (key === ' ' || key === 'Enter') {
    event.preventDefault();
    if (dialogue.length) advanceDialogue();
    return;
  }
  if (key === 'Escape') { selected = null; focusIndex = -1; hoverSpot = null; return; }
  if (key >= '1' && key <= '6') { clickInventory(Number(key) - 1); return; }
  const lower = key.toLowerCase();
  if (lower === 'h') pressButton('hint');
  else if (lower === 'm') pressButton('sound');
  else if (lower === 'x' && selected) { say(examineItem(state, selected)); playSound('page'); }
  else if (lower === 'a' || lower === 'd') {
    walkTarget = Math.min(1180, Math.max(90, wrenX + (lower === 'a' ? -180 : 180)));
    pendingAction = null;
    facing = lower === 'a' ? -1 : 1;
  }
});

// ---- drawing the interface over the painting ------------------------------
function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(text, x, y, maxWidth, lineHeight, maxLines) {
  const words = text.split(' ');
  const lines = [];
  let current = '';
  for (const word of words) {
    const trial = current ? `${current} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else current = trial;
  }
  if (current) lines.push(current);
  lines.slice(0, maxLines).forEach((textLine, i) => ctx.fillText(textLine, x, y + i * lineHeight));
  return Math.min(lines.length, maxLines);
}

function drawHud() {
  ctx.fillStyle = 'rgba(14,18,36,0.88)';
  ctx.fillRect(0, 0, W, 46);
  ctx.fillStyle = 'rgba(232,182,76,0.65)';
  ctx.fillRect(0, 46, W, 2);
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe9b8';
  ctx.font = '700 23px Georgia, "Times New Roman", serif';
  ctx.fillText(TITLE, 22, 24);
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = '#c9d4ea';
  ctx.fillText(`${SCENE_NAMES[state.scene].split(' —')[0]}  ·  ${objectiveFor(state)}`, 292, 24);
  // brass moths
  for (let i = 0; i < 3; i++) {
    const x = 916 + i * 30;
    ctx.fillStyle = i < state.moths.length ? '#e8b64c' : 'rgba(200,205,220,0.28)';
    ctx.beginPath(); ctx.ellipse(x - 6, 22, 7, 4.4, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + 6, 22, 7, 4.4, 0.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(x - 1.6, 15, 3.2, 15);
  }
  ctx.font = '600 15px Georgia, serif';
  for (const btn of BUTTONS) {
    const label = btn.id === 'sound' && muted ? 'Muted (M)' : btn.label;
    ctx.fillStyle = 'rgba(44,54,88,0.95)';
    rr(btn.x, btn.y, btn.w, btn.h, 9); ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,138,0.55)'; ctx.lineWidth = 1.6;
    rr(btn.x, btn.y, btn.w, btn.h, 9); ctx.stroke();
    ctx.fillStyle = '#ffe9b8';
    ctx.textAlign = 'center';
    ctx.fillText(label, btn.x + btn.w / 2, btn.y + btn.h / 2 + 1);
    ctx.textAlign = 'left';
  }
}

const SPEAKER_COLOURS = { Wren: '#ffd98a', Bram: '#9fd8c9', Logbook: '#e8c9a8', Hint: '#a8c8ff', 'The Petrel': '#ffb08a' };

function drawDialogue() {
  const box = DIALOGUE_BOX;
  ctx.fillStyle = 'rgba(16,20,40,0.92)';
  rr(box.x, box.y, box.w, box.h, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(232,182,76,0.75)'; ctx.lineWidth = 2.4;
  rr(box.x, box.y, box.w, box.h, 16); ctx.stroke();
  ctx.textBaseline = 'alphabetic';
  if (choices) {
    ctx.font = '19px Georgia, serif';
    for (const rect of choiceRects()) {
      const hot = mouse.x >= rect.x && mouse.x <= rect.x + rect.w && mouse.y >= rect.y && mouse.y <= rect.y + rect.h;
      ctx.fillStyle = hot ? 'rgba(232,182,76,0.28)' : 'rgba(52,64,104,0.65)';
      rr(rect.x, rect.y, rect.w, rect.h, 8); ctx.fill();
      ctx.fillStyle = '#ffe9b8';
      ctx.fillText(rect.choice.text, rect.x + 14, rect.y + 18);
    }
    ctx.font = '15px Georgia, serif';
    ctx.fillStyle = '#93a4c4';
    ctx.fillText('Click a reply, or press 1–3. Bram will remember it.', box.x + 830, box.y + 52);
    return;
  }
  if (!dialogue.length) {
    ctx.font = 'italic 19px Georgia, serif';
    ctx.fillStyle = '#c9d4ea';
    const tip = selected
      ? `${ITEMS[selected].name} selected — click a hotspot to use it, another item to combine, or click it again to examine.`
      : 'Click a glowing hotspot to walk there and use it. Tab cycles hotspots; H asks for a hint.';
    wrapText(tip, box.x + 28, box.y + 40, box.w - 56, 26, 2);
    return;
  }
  const current = dialogue[0];
  ctx.fillStyle = SPEAKER_COLOURS[current.who] || '#ffe9b8';
  ctx.font = '700 19px Georgia, serif';
  ctx.fillText(current.who, box.x + 28, box.y + 27);
  ctx.fillStyle = '#f2ead8';
  ctx.font = '21px Georgia, serif';
  wrapText(current.text, box.x + 28, box.y + 55, box.w - 170, 26, 2);
  if (dialogue.length > 1 || true) {
    ctx.font = '15px Georgia, serif';
    ctx.fillStyle = '#93a4c4';
    ctx.textAlign = 'right';
    ctx.fillText('click / Space ▸', box.x + box.w - 24, box.y + box.h - 14);
    ctx.textAlign = 'left';
  }
}

function drawInventory() {
  const box = INVENTORY_BOX;
  ctx.fillStyle = 'rgba(24,20,34,0.94)';
  rr(box.x, box.y, box.w, box.h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(232,182,76,0.55)'; ctx.lineWidth = 2;
  rr(box.x, box.y, box.w, box.h, 14); ctx.stroke();
  ctx.fillStyle = '#c9a86a';
  ctx.font = '700 12px Georgia, serif';
  ctx.fillText('INVENTORY', box.x + 16, box.y + 28);
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = '#93a4c4';
  ctx.fillText('1–6 select', box.x + 16, box.y + 48);
  state.inventory.forEach((item, i) => {
    const x = box.x + 104 + i * SLOT;
    const y = box.y + 5;
    ctx.fillStyle = selected === item ? 'rgba(232,182,76,0.30)' : 'rgba(52,58,86,0.75)';
    rr(x, y, SLOT - 8, 54, 10); ctx.fill();
    ctx.strokeStyle = selected === item ? '#ffd98a' : 'rgba(200,205,220,0.35)';
    ctx.lineWidth = selected === item ? 3 : 1.6;
    rr(x, y, SLOT - 8, 54, 10); ctx.stroke();
    paintItemIcon(ctx, item, x + (SLOT - 8) / 2, y + 20, 36, item === 'lantern' && state.flags.lanternLit);
    ctx.fillStyle = '#f2ead8';
    ctx.font = '600 12.5px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(item === 'lantern' && state.flags.lanternLit ? 'Lit lantern' : ITEMS[item].short, x + (SLOT - 8) / 2, y + 47);
    ctx.textAlign = 'left';
  });
  const noteX = box.x + 104 + Math.max(state.inventory.length, 2) * SLOT + 14;
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = '#c9d4ea';
  const note = selected
    ? `${ITEMS[selected].name}: ${ITEMS[selected].blurb}`
    : `Click an item to select it; click a second item to combine. ${savedNote ? 'Progress saved on this device.' : ''}`;
  wrapText(note, noteX, box.y + 27, box.x + box.w - noteX - 18, 21, 2);
}

function drawTitle() {
  ctx.fillStyle = 'rgba(8,11,26,0.55)';
  ctx.fillRect(0, 0, W, H);
  const x = 290, y = 128, w = 700, h = 470;
  ctx.fillStyle = 'rgba(16,20,40,0.94)';
  rr(x, y, w, h, 22); ctx.fill();
  ctx.strokeStyle = 'rgba(232,182,76,0.85)'; ctx.lineWidth = 3;
  rr(x, y, w, h, 22); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9b8';
  ctx.font = '700 54px Georgia, serif';
  ctx.fillText(TITLE, W / 2, y + 78);
  ctx.font = 'italic 20px Georgia, serif';
  ctx.fillStyle = '#c9d4ea';
  ctx.fillText('A point-and-click mystery in three scenes', W / 2, y + 116);
  ctx.font = '20px Georgia, serif';
  ctx.fillStyle = '#f2ead8';
  const story = 'The Gullrock light has gone out, keeper Bram has twisted his ankle, and the ferry Petrel makes the channel at midnight. You are Wren, the apprentice. Talk, search, combine, and relight the lamp — in the order the logbook insists on.';
  // centred wrap
  const words = story.split(' ');
  let lineText = '';
  let ly = y + 168;
  for (const word of words) {
    const trial = lineText ? `${lineText} ${word}` : word;
    if (ctx.measureText(trial).width > w - 110 && lineText) {
      ctx.fillText(lineText, W / 2, ly);
      ly += 30;
      lineText = word;
    } else lineText = trial;
  }
  if (lineText) ctx.fillText(lineText, W / 2, ly);
  ctx.font = '16.5px Georgia, serif';
  ctx.fillStyle = '#93a4c4';
  ctx.fillText('Mouse: click hotspots, items and replies · Keyboard: Tab + Enter, 1–6, H hint, M sound', W / 2, y + 322);
  for (const btn of TITLE_BUTTONS) {
    const hot = mouse.x >= btn.x && mouse.x <= btn.x + btn.w && mouse.y >= btn.y && mouse.y <= btn.y + btn.h;
    ctx.fillStyle = hot ? '#e8b64c' : 'rgba(52,64,104,0.95)';
    rr(btn.x, btn.y, btn.w, btn.h, 14); ctx.fill();
    ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 2.4;
    rr(btn.x, btn.y, btn.w, btn.h, 14); ctx.stroke();
    ctx.fillStyle = hot ? '#241a08' : '#ffe9b8';
    ctx.font = '700 22px Georgia, serif';
    ctx.fillText(btn.label, btn.x + btn.w / 2, btn.y + btn.h / 2 + 8);
  }
  ctx.textAlign = 'left';
}

function drawWin() {
  ctx.fillStyle = 'rgba(8,11,26,0.42)';
  ctx.fillRect(0, 0, W, H);
  const x = 340, y = 196, w = 600, h = 416;
  ctx.fillStyle = 'rgba(16,20,40,0.95)';
  rr(x, y, w, h, 22); ctx.fill();
  ctx.strokeStyle = '#e8b64c'; ctx.lineWidth = 3;
  rr(x, y, w, h, 22); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9b8';
  ctx.font = '700 42px Georgia, serif';
  ctx.fillText('The light turns again', W / 2, y + 66);
  ctx.font = '20px Georgia, serif';
  ctx.fillStyle = '#f2ead8';
  const mins = Math.floor(elapsed / 60);
  const secs = String(Math.floor(elapsed % 60)).padStart(2, '0');
  const lines = [
    'The Petrel threads the channel under your beam,',
    'horn still echoing off the rocks.',
    '',
    `Time ${mins}:${secs} · Clicks ${state.clicks} · Hints ${state.hints}`,
    `Brass moths ${state.moths.length} of 3 · Bram\u2019s trust ${state.trust > 0 ? 'earned' : state.trust < 0 ? 'tested, then earned' : 'steady'}`,
  ];
  lines.forEach((text, i) => ctx.fillText(text, W / 2, y + 122 + i * 34));
  ctx.fillStyle = '#e8b64c';
  rr(470, 500, 340, 52, 14); ctx.fill();
  ctx.fillStyle = '#241a08';
  ctx.font = '700 22px Georgia, serif';
  ctx.fillText('Play again', W / 2, 534);
  ctx.fillStyle = 'rgba(52,64,104,0.95)';
  rr(540, 562, 200, 38, 12); ctx.fill();
  ctx.fillStyle = '#ffe9b8';
  ctx.font = '600 17px Georgia, serif';
  ctx.fillText('Keep looking', W / 2, 587);
  ctx.textAlign = 'left';
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (!reducedMotion) clock += dt;
  if (mode === 'play' && !state.won) elapsed += dt;

  let walking = false;
  if (walkTarget !== null && mode === 'play') {
    const speed = reducedMotion ? 4000 : 360;
    const step = speed * dt;
    if (Math.abs(walkTarget - wrenX) <= step) {
      wrenX = walkTarget;
      walkTarget = null;
      if (pendingAction) {
        const action = pendingAction;
        pendingAction = null;
        doAction(action.id, action.item);
      }
    } else {
      wrenX += Math.sign(walkTarget - wrenX) * step;
      walking = true;
    }
  }

  paintScene(ctx, {
    scene: state.scene,
    flags: state.flags,
    won: state.won,
    t: clock,
    wrenX,
    facing,
    walking,
  });
  if (mode === 'play' && hoverSpot && !choices) {
    const label = selected
      ? `Use ${ITEMS[selected].short.toLowerCase()} on ${hoverSpot.label.toLowerCase()}`
      : hoverSpot.label;
    paintHotspotGlow(ctx, hoverSpot, label);
  }
  drawHud();
  drawDialogue();
  drawInventory();
  if (mode === 'title') drawTitle();
  if (mode === 'play' && state.won && !dialogue.length && !winDismissed) drawWin();
  requestAnimationFrame(frame);
}

say([{ who: 'Wren', text: 'The light is out. Click Begin the night when you are ready.' }]);
requestAnimationFrame(frame);
