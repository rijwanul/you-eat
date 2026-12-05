/* Training mode: guided, labeled actions. The tracker values recorded during each action are used to fit
   this child's own thresholds and to score how well they work. Everything stays on this device. */

/* TRAIN-FIT-START */
const TRAIN_ACTIONS = [
  { id: 'look',  icon: 'monitor',        secs: 5, need: 'faceOk' },
  { id: 'plate', icon: 'utensils',       secs: 5, need: 'faceOk' },
  { id: 'side',  icon: 'move-horizontal', secs: 5, need: 'face' },
  { id: 'chew',  icon: 'cookie',         secs: 8, need: 'faceOk' },
  { id: 'talk',  icon: 'message-circle', secs: 6, need: 'faceOk' },
  { id: 'still', icon: 'pause',          secs: 5, need: 'faceOk' }
];
const CHEW_CANDIDATES = [0.005, 0.0075, 0.01, 0.015, 0.02, 0.03, 0.04, 0.06, 0.08];
const tClamp = (v, a, b) => Math.min(b, Math.max(a, v));
const tMedian = a => { if (!a.length) return 0; const b = a.slice().sort((x, y) => x - y); return b[Math.floor(b.length / 2)]; };
const tPct = (a, p) => { if (!a.length) return 0; const b = a.slice().sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(p * b.length))]; };

function lookingWith(s, cal) {
  return Math.abs(s.yaw - cal.yaw) <= cal.tolYaw && s.pitch <= cal.pitch + cal.tolPitch && s.eye <= cal.eyeDown + cal.tolEye;
}
/* the threshold sits between "still looking" and "clearly looking away", leaning towards forgiving */
function tolBetween(lookEdge, awayMid, lo, hi) {
  const v = awayMid > lookEdge ? lookEdge + 0.6 * (awayMid - lookEdge) : lookEdge * 1.2 + 0.02;
  return tClamp(v, lo, hi);
}
function replayChew(samples, thr, makeDet) {
  if (!samples.length) return 0;
  const d = makeDet(); let on = 0, n = 0;
  const t0 = samples[0].t;
  for (const s of samples) {
    const r = d.push(s.t, s.sig, thr);
    if (s.t - t0 >= 2000) { n++; if (r.chewing) on++; }
  }
  return n ? on / n : 0;
}
/* seg: { look, plate, side: [{yaw,pitch,eye}], chew, talk, still: [{t,sig}] } */
function fitTraining(seg, makeDet) {
  const MIN = 15;
  if (!seg.look || seg.look.length < MIN) return null;
  const L = seg.look;
  const base = { yaw: tMedian(L.map(s => s.yaw)), pitch: tMedian(L.map(s => s.pitch)), eyeDown: tMedian(L.map(s => s.eye)) };
  const lookYaw = tPct(L.map(s => Math.abs(s.yaw - base.yaw)), 0.95);
  const lookPitch = Math.max(0, tPct(L.map(s => s.pitch - base.pitch), 0.95));
  const lookEye = Math.max(0, tPct(L.map(s => s.eye - base.eyeDown), 0.95));
  const cal = Object.assign({}, base, { tolYaw: 0.15, tolPitch: 0.06, tolEye: 0.25 });
  const has = k => seg[k] && seg[k].length >= MIN;
  if (has('side')) cal.tolYaw = tolBetween(lookYaw, tMedian(seg.side.map(s => Math.abs(s.yaw - base.yaw))), 0.08, 0.25);
  else cal.tolYaw = tClamp(lookYaw * 1.4 + 0.04, 0.10, 0.25);
  if (has('plate')) {
    cal.tolPitch = tolBetween(lookPitch, tMedian(seg.plate.map(s => s.pitch - base.pitch)), 0.04, 0.12);
    cal.tolEye = tolBetween(lookEye, tMedian(seg.plate.map(s => s.eye - base.eyeDown)), 0.15, 0.40);
  } else {
    cal.tolPitch = tClamp(lookPitch * 1.3 + 0.03, 0.05, 0.12);
    cal.tolEye = tClamp(lookEye * 1.3 + 0.10, 0.20, 0.40);
  }
  const frac = (arr, want) => arr.length ? arr.filter(s => lookingWith(s, cal) === want).length / arr.length : null;
  const scores = { look: frac(L, true), plate: has('plate') ? frac(seg.plate, false) : null, side: has('side') ? frac(seg.side, false) : null };

  let chewThr = null;
  if (has('chew')) {
    const negs = ['talk', 'still'].filter(has).map(k => seg[k]);
    const rows = CHEW_CANDIDATES.map(c => {
      const pos = replayChew(seg.chew, c, makeDet);
      const fp = negs.map(n => replayChew(n, c, makeDet));
      const neg = fp.length ? 1 - fp.reduce((x, y) => x + y, 0) / fp.length : 1;
      return { c, pos, sc: 0.5 * pos + 0.5 * neg };
    });
    const top = Math.max(...rows.map(r => r.sc));
    const good = rows.filter(r => r.sc >= top - 0.02), best = good[Math.floor((good.length - 1) / 2)];   // among the best, the middle one
    if (best && best.pos >= 0.3) {
      chewThr = best.c;
      scores.chew = best.pos;
      ['talk', 'still'].forEach(k => { if (has(k)) scores[k] = 1 - replayChew(seg[k], best.c, makeDet); });
    } else {
      scores.chew = best ? best.pos : 0;
    }
  }
  const vals = Object.values(scores).filter(v => v !== null && v !== undefined);
  const score = vals.length ? Math.round(100 * vals.reduce((a, b) => a + b, 0) / vals.length) : 0;
  return { cal, chewThr, scores, score };
}
/* TRAIN-FIT-END */

/* ---- UI ---- */
let trainActive = false, trainRun = null, trainResult = null;
const trainState = () => document.querySelector('#train .tstate.active');
function trainShow(name) { document.querySelectorAll('#train .tstate').forEach(s => s.classList.toggle('active', s.dataset.ts === name)); }

function trainUpdateInfo() {
  $('trainLast').textContent = S.train ? t('trainLast', { s: S.train.score, d: new Date(S.train.at).toLocaleDateString() }) : t('trainNever');
}
async function openTraining() {
  if (!guardOn) {
    $('trainStart').disabled = true;
    const ok = await startGuard();
    $('trainStart').disabled = false;
    if (!ok) { toast(t('stepCamError', { msg: lastStartError })); return; }
  }
  try { if (isPlaying()) player.pauseVideo(); } catch (e) {}
  trainActive = true; trainRun = null; trainResult = null;
  $('trainCount').textContent = '';
  $('train').classList.add('show'); trainShow('intro'); icons();
}
function closeTraining() { trainActive = false; trainRun = null; $('train').classList.remove('show'); updateCamPlacement(); }

function trainBegin() {
  trainRun = { i: 0, seg: {}, phase: 'lead', ms: 0, got: 0, wait: 0 };
  trainEnter();
}
function trainEnter() {
  const a = TRAIN_ACTIONS[trainRun.i];
  trainRun.phase = 'lead'; trainRun.ms = 0; trainRun.wait = 0; trainRun.seg[a.id] = trainRun.seg[a.id] || [];
  $('trainIcon').innerHTML = '<i data-lucide="' + a.icon + '"></i>'; icons();
  $('trainLabel').textContent = t('trainA_' + a.id);
  $('trainHelp').textContent = t('trainH_' + a.id);
  $('trainCount').textContent = t('stepOf', { n: trainRun.i + 1, m: TRAIN_ACTIONS.length });
  $('trainFill').style.width = '0';
  trainShow('run');
}
const LEAD_MS = 2500, MAX_WAIT_MS = 15000;
function trainTick(r, now, dt) {
  if (!trainRun) return;
  const a = TRAIN_ACTIONS[trainRun.i];
  const ok = a.need === 'face' ? r.face : r.faceOk;
  if (trainRun.phase === 'lead') {
    trainRun.ms += dt; $('trainSub').textContent = t('trainReady', { n: Math.max(1, Math.ceil((LEAD_MS - trainRun.ms) / 1000)) });
    if (trainRun.ms >= LEAD_MS) { trainRun.phase = 'rec'; trainRun.ms = 0; }
    return;
  }
  if (!ok) {   // the clock waits until the face is back
    trainRun.wait += dt; $('trainSub').textContent = t('trainNoFace');
    if (trainRun.wait >= MAX_WAIT_MS) trainNext();
    return;
  }
  trainRun.ms += dt;
  const s = { t: now, yaw: r.yaw, pitch: r.pitch, eye: r.eyeDown, sig: r.sig };
  trainRun.seg[a.id].push(s);
  $('trainSub').textContent = t('trainGo', { n: Math.max(0, Math.ceil((a.secs * 1000 - trainRun.ms) / 1000)) });
  $('trainFill').style.width = Math.min(100, trainRun.ms / (a.secs * 1000) * 100) + '%';
  if (trainRun.ms >= a.secs * 1000) trainNext();
}
function trainNext() {
  if (trainRun.i + 1 < TRAIN_ACTIONS.length) { trainRun.i++; trainEnter(); return; }
  const seg = trainRun.seg; trainRun = null;
  trainResult = fitTraining(seg, makeChewDetector);
  trainShowResult();
}
function trainShowResult() {
  const R = trainResult;
  if (!R) { trainShow('fail'); return; }
  $('trainScore').textContent = R.score + '%';
  $('trainVerdict').textContent = t(R.score >= 85 ? 'trainGreat' : R.score >= 65 ? 'trainOk' : 'trainLow');
  const ul = $('trainRows'); ul.innerHTML = '';
  for (const a of TRAIN_ACTIONS) {
    const v = R.scores[a.id], li = document.createElement('li');
    li.innerHTML = '<i data-lucide="' + a.icon + '"></i><span></span><b></b>';
    li.querySelector('span').textContent = t('trainR_' + a.id);
    const b = li.querySelector('b');
    b.textContent = v === null || v === undefined ? '-' : Math.round(v * 100) + '%';
    if (v !== null && v !== undefined) li.classList.add(v >= 0.85 ? 'good' : v >= 0.6 ? 'mid' : 'bad');
    ul.appendChild(li);
  }
  $('trainChewNote').textContent = R.chewThr === null ? t('trainChewKept') : '';
  $('trainCount').textContent = '';
  trainShow('result'); icons();
}
function trainSave() {
  const R = trainResult; if (!R) return;
  setCal(R.cal);
  if (R.chewThr !== null) S.chew = R.chewThr;
  S.train = { score: R.score, at: Date.now() };
  saveS(); updateCalBtn(); fillSettings(); trainUpdateInfo();
  toast(t('trainSaved')); closeTraining();
}
$('trainStart').onclick = trainBegin;
$('trainClose').onclick = closeTraining;
$('trainRetry').onclick = () => { trainShow('intro'); };
$('trainFailRetry').onclick = () => { trainShow('intro'); };
$('trainSave').onclick = trainSave;
$('trainDiscard').onclick = closeTraining;
$('trainBtn').onclick = openTraining;
trainUpdateInfo();
