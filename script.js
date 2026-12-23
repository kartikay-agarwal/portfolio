const EMAIL = 'kartikayagarwal10@gmail.com';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

$('#year').textContent = new Date().getFullYear();

/* ---------- What the visitor needs, shared by the hero and the form ---------- */
const NEEDS = {
  backend: 'a backend',
  infra: 'infrastructure',
  ai: 'an AI pipeline',
};
const chosen = new Set();
const message = $('#message');
let edited = false;

const list = items => items.length < 3 ? items.join(' and ') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;

function opener() {
  const topics = Object.keys(NEEDS).filter(k => chosen.has(k)).map(k => NEEDS[k]);
  if (chosen.has('role')) {
    return topics.length ? `I’m hiring for a role that involves ${list(topics)}. Can we talk?` : 'I’m hiring, and I’d like to talk about a role.';
  }
  return topics.length ? `I need help with ${list(topics)}. Are you available?` : 'I saw your portfolio and would like to talk.';
}
function fullDraft() {
  const prompts = chosen.has('role') ? '\n\nCompany and role: \nLocation or remote: \nStart date: '
    : chosen.size ? '\n\nWhat we’re building: \nTimeline: \nBudget: ' : '';
  return `Hi Kartikay,\n\n${opener()}${prompts}`;
}
const subject = () => chosen.has('role') ? 'A role for you' : chosen.size ? 'A project for you' : 'Hello from your portfolio';
const mailto = text => `mailto:${EMAIL}?subject=${encodeURIComponent(subject())}&body=${encodeURIComponent(text.replace(/\r?\n/g, '\r\n'))}`;

function refreshLinks() {
  $$('[data-mailto]').forEach(a => { a.href = mailto(fullDraft()); });
  $('#gmail').href = `https://mail.google.com/mail/?view=cm&fs=1&to=${EMAIL}&su=${encodeURIComponent(subject())}&body=${encodeURIComponent(message.value)}`;
}
function render() {
  $('#draft').textContent = chosen.size ? `“Hi Kartikay, ${opener()}”` : 'Plug in what you need. I’ll draft the email.';
  $('[data-mailto]').textContent = chosen.size ? 'Send this email' : 'Email me';
  if (!edited) message.value = fullDraft();
  $$('.plug').forEach((p, i) => {
    const on = chosen.has(p.dataset.need);
    p.setAttribute('aria-pressed', String(on));
    $$('.sockets i')[i].classList.toggle('on', on);
  });
  $$('#brief input').forEach(i => { i.checked = chosen.has(i.value); });
  refreshLinks();
}
function setNeed(need, on) {
  chosen[on ? 'add' : 'delete'](need);
  render();
  wake();
}

message.addEventListener('input', () => { edited = message.value.trim() !== ''; refreshLinks(); });
$$('#brief input').forEach(i => i.addEventListener('change', () => setNeed(i.value, i.checked)));
$('#brief').addEventListener('submit', e => { e.preventDefault(); location.href = mailto(message.value); });
$$('[data-plug]').forEach(a => a.addEventListener('click', () => setNeed(a.dataset.plug, true)));

let toastTimer;
function toast(text) {
  const t = $('#toast');
  t.textContent = text;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 3200);
}
$$('[data-copy]').forEach(b => b.addEventListener('click', async () => {
  const isAddress = b.dataset.copy === 'address';
  try {
    await navigator.clipboard.writeText(isAddress ? EMAIL : message.value);
    toast(isAddress ? `Copied ${EMAIL}` : 'Message copied');
  } catch {
    toast(isAddress ? EMAIL : 'Couldn’t copy. Select the text and copy it instead.');
  }
}));

/* ---------- Patch cables: each plug is a spring, the cable a curve that lags it ---------- */
const stage = $('#stage');
const svg = $('#cables');
const NS = 'http://www.w3.org/2000/svg';
const ANCHORS = [.34, .06, .95, .62];  // where each cable leaves the tray, as a share of the width
const HANG = [.44, .72, .52, .8];      // resting depth, as a share of the free space above the box
let size = { w: 0, boxTop: 0 };
let frame = 0;
let last = 0;

const cables = $$('.plug').map((el, i) => {
  const color = getComputedStyle(el).getPropertyValue('--c').trim();
  const paths = [['rgb(0 0 0 / .28)', 15], [color, 13], ['rgb(255 255 255 / .38)', 3]].map(([stroke, width]) => {
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('fill', 'none');
    p.setAttribute('stroke', stroke);
    p.setAttribute('stroke-width', width);
    svg.append(p);
    return p;
  });
  paths[0].setAttribute('transform', 'translate(7 9)');
  paths[2].setAttribute('transform', 'translate(-2.5 0)');
  return { el, i, paths, need: el.dataset.need, x: 0, y: 0, vx: 0, vy: 0, bend: 0, vb: 0, drag: null };
});

function target(c) {
  const x = size.w * (c.i + .5) / 4;
  const h = c.el.offsetHeight;
  if (chosen.has(c.need)) return { x, y: size.boxTop - h + 22 }; // tip hidden inside the box
  return { x, y: (size.boxTop - h - 24) * HANG[c.i] };
}
function draw(c) {
  const ax = size.w * ANCHORS[c.i];
  const reach = Math.max(c.y + 40, 40);
  const bx = c.x + c.bend;
  const d = `M${ax} -40C${ax + c.bend * .6} ${reach * .4 - 40} ${bx} ${c.y - reach * .55} ${c.x} ${c.y + 3}`;
  c.paths.forEach(p => p.setAttribute('d', d));
  const tilt = chosen.has(c.need) && !c.drag ? 0 : Math.max(-22, Math.min(22, c.bend * .35));
  c.el.style.transform = `translate(${c.x}px, ${c.y}px) rotate(${tilt}deg)`;
}
function step(now) {
  const dt = Math.min((now - last) / 1000, .032);
  last = now;
  let moving = false;
  for (const c of cables) {
    const t = c.drag || target(c);
    const k = c.drag ? 420 : 120;
    const damp = c.drag ? 34 : 15;
    c.vx += ((t.x - c.x) * k - c.vx * damp) * dt;
    c.vy += ((t.y - c.y) * k - c.vy * damp) * dt;
    c.vb += (-c.bend * 60 - c.vb * 4.5 - c.vx * 3) * dt;
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.bend = Math.max(-90, Math.min(90, c.bend + c.vb * dt));
    if (Math.abs(c.vx) + Math.abs(c.vy) + Math.abs(c.vb) > .6 || Math.abs(t.x - c.x) + Math.abs(t.y - c.y) + Math.abs(c.bend) > .4) moving = true;
    draw(c);
  }
  frame = moving ? requestAnimationFrame(step) : 0;
}
function settle() {
  for (const c of cables) {
    Object.assign(c, c.drag || target(c), { vx: 0, vy: 0, vb: 0, bend: 0 });
    draw(c);
  }
}
function wake() {
  if (reduced.matches) return settle();
  if (!frame) { last = performance.now(); frame = requestAnimationFrame(step); }
}
function measure() {
  size = { w: stage.clientWidth, boxTop: $('.box').offsetTop };
  wake();
}

for (const c of cables) {
  let start = null;
  let dragged = false;
  c.el.addEventListener('pointerdown', e => {
    dragged = false;
    if (e.pointerType === 'touch' || e.button !== 0) return; // touch taps; it must stay free to scroll
    start = { px: e.clientX, py: e.clientY, x: c.x, y: c.y };
    c.el.setPointerCapture(e.pointerId);
  });
  c.el.addEventListener('pointermove', e => {
    if (!start) return;
    const dx = e.clientX - start.px;
    const dy = e.clientY - start.py;
    if (!dragged && Math.hypot(dx, dy) < 6) return;
    dragged = true;
    c.drag = { x: start.x + dx, y: Math.min(start.y + dy, size.boxTop - c.el.offsetHeight + 22) };
    wake();
  });
  const release = () => {
    if (!start) return;
    start = null;
    if (!dragged) return;
    const low = c.drag.y > size.boxTop - c.el.offsetHeight - 40;
    c.drag = null;
    setNeed(c.need, low);
  };
  c.el.addEventListener('pointerup', release);
  c.el.addEventListener('pointercancel', release);
  c.el.addEventListener('click', e => {
    if (dragged && e.detail !== 0) { dragged = false; return; }
    setNeed(c.need, !chosen.has(c.need));
  });
}

size = { w: stage.clientWidth, boxTop: $('.box').offsetTop };
// Drawn in place straight away, then set swinging, so nothing depends on the animation running.
settle();
if (!reduced.matches) cables.forEach((c, i) => { c.vb = i % 2 ? 620 : -620; c.vy = -700; });
new ResizeObserver(measure).observe(stage);
new ResizeObserver(measure).observe($('.box'));
render();

/* ---------- Tube clock, Vellore time ---------- */
const clock = $('#clock');
const DIGITS = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'];
const H = y => `M11.5 ${y}l10 -10h47l10 10l-10 10h-47z`;
const V = (x, y) => `M${x} ${y + 1.5}l10 10v50l-10 10l-10 -10v-50z`;
const SEGMENTS = { a: H(10), b: V(80, 10), c: V(80, 83), d: H(156), e: V(10, 83), f: V(10, 10), g: H(83) };
const make = (tag, attrs, parent) => {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  parent.append(el);
  return el;
};
// Hours and minutes at full size, seconds smaller on the same baseline
const slots = [[0, 0, 1], [112, 0, 1], [262, 0, 1], [374, 0, 1], [494, 83, .5], [550, 83, .5]].map(([x, y, scale]) => {
  const g = make('g', { transform: `translate(${x} ${y}) scale(${scale})` }, clock);
  return Object.fromEntries(Object.entries(SEGMENTS).map(([k, d]) => [k, make('path', { d, class: 'seg' }, g)]));
});
[48, 98].forEach(y => make('rect', { x: 222, y, width: 20, height: 20, rx: 4, class: 'seg on' }, clock));
const half = make('text', { x: 494, y: 40, class: 'half' }, clock);
const format = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });
function tick() {
  const parts = Object.fromEntries(format.formatToParts(new Date()).map(p => [p.type, p.value]));
  const digits = parts.hour.padStart(2, '0') + parts.minute + parts.second;
  slots.forEach((segs, i) => {
    const lit = i === 0 && digits[0] === '0' ? '' : DIGITS[digits[i]];
    for (const k in segs) segs[k].classList.toggle('on', lit.includes(k));
  });
  half.textContent = parts.dayPeriod;
  const now = `${Number(parts.hour)}:${parts.minute} ${parts.dayPeriod}`;
  if ($('#now').textContent !== now) $('#now').textContent = now;
}
tick();
setInterval(tick, 1000);
