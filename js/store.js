/* Settings, theme and the parental code. Everything is stored on this device only. */
const $ = id => document.getElementById(id);
const DEFAULTS = { v: 5, limit: 90, resume: 4, sens: 0.78, chew: 0.02, grace: 5, cals: {}, onboarded: false, video: 'XqZsoesa55w', hidden: [], custom: [], key: '', theme: 'default', train: null };

function loadSettings() {
  let o = {};
  try { o = JSON.parse(localStorage.getItem('eatmode') || '{}'); } catch (e) {}
  const s = Object.assign({}, DEFAULTS, o);
  if (!o.v || o.v < 2) s.chew = DEFAULTS.chew;     // older chew value used a different scale
  if (!o.v || o.v < 3) s.sens = DEFAULTS.sens;     // more forgiving default for looking down at the screen
  if (s.cal) { s.cals = Object.assign({}, s.cals); if (!s.cals.portrait) s.cals.portrait = s.cal; }   // older single calibration
  delete s.cal;
  s.cals = s.cals || {};
  s.hidden = Array.isArray(s.hidden) ? s.hidden.slice() : [];
  s.custom = Array.isArray(s.custom) ? s.custom.slice() : [];
  s.v = DEFAULTS.v;
  return s;
}
let S = loadSettings();
function saveS() { try { localStorage.setItem('eatmode', JSON.stringify(S)); } catch (e) {} }

/* calibration is kept separately for portrait and landscape, because the camera sits in a different place */
function curOrient() { return (window.matchMedia && matchMedia('(orientation: landscape)').matches) ? 'landscape' : 'portrait'; }
function getCal() { return S.cals[curOrient()] || null; }
function setCal(c) { if (c) S.cals[curOrient()] = c; else delete S.cals[curOrient()]; saveS(); }

function applyTheme() {
  document.documentElement.dataset.theme = S.theme || 'default';
  const dark = S.theme === 'dark' || (S.theme !== 'light' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  const m = document.querySelector('meta[name=theme-color]');
  if (m) m.content = dark ? '#0f1115' : '#f5f6f8';
}

function icons() { try { if (window.lucide) lucide.createIcons(); } catch (e) {} }

function toast(msg) {
  const el = $('toast'); el.textContent = msg; el.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('show'), 2200);
}

/* ---- parental code: salted hash, never stored in plain text ---- */
function cyrb53(str) {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
}
async function hashPin(pin, salt) {
  const text = salt + ':' + pin;
  if (window.crypto && crypto.subtle) {
    const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(d)).map(b => b.toString(16).padStart(2, '0')).join('');
  }
  return cyrb53(text);
}
function hasPin() { try { return !!localStorage.getItem('youeat.pin'); } catch (e) { return false; } }
async function savePin(pin) {
  const salt = Math.random().toString(36).slice(2) + Date.now().toString(36);
  const hash = await hashPin(pin, salt);
  try { localStorage.setItem('youeat.pin', JSON.stringify({ salt, hash })); } catch (e) {}
}
async function checkPin(pin) {
  try {
    const o = JSON.parse(localStorage.getItem('youeat.pin') || 'null');
    return !!o && (await hashPin(pin, o.salt)) === o.hash;
  } catch (e) { return false; }
}
