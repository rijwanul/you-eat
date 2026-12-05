/* Guided setup: camera permission, phone placement, calibration with a moving pointer, video choice, start.
   Modes: 'first' (after the parental code is set), 'session' (each new meal), 'calibrate' (from Settings). */
let setupActive = false, setupMode = 'first', setupSteps = [], setupI = 0, setupVideo = null;
let calibRun = null, lightT = 0, calSkipChecks = false, pausedByRotate = false;

/* where the pointer goes, in percent of the imaginary video area: the centre first, then the four corners */
const CAL_PLAN = [
  { x: 50, y: 50, ms: 3000, kind: 'center' },
  { x: 10, y: 14, ms: 750, kind: 'corner' },
  { x: 90, y: 14, ms: 750, kind: 'corner' },
  { x: 90, y: 86, ms: 750, kind: 'corner' },
  { x: 10, y: 86, ms: 750, kind: 'corner' }
];
const CAL_TOTAL = CAL_PLAN.reduce((a, p) => a + p.ms, 0);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const median = a => { const b = a.slice().sort((x, y) => x - y); return b[Math.floor(b.length / 2)]; };

const stepName = () => setupSteps[setupI];
function setupCamWanted() { return setupActive && stepName() === 'place'; }
function calibActive() { return !!calibRun; }

function openSetup(mode) {
  setupMode = mode;
  setupSteps = mode === 'first' ? ['camera', 'place', 'calibrate', 'video', 'ready']
    : mode === 'session' ? ['place', 'calibrate', 'video', 'ready']
    : mode === 'rotate' ? ['place', 'calibrate'] : ['calibrate'];
  setupI = 0; calibRun = null; setupActive = true; calSkipChecks = false;
  setupVideo = S.video || SUGGESTED[0].id;
  $('setup').classList.add('show');
  renderStep();
}
function closeSetup() {
  setupActive = false; calibRun = null;
  $('setup').classList.remove('show');
  updateCamPlacement();
  if (pausedByRotate) {   // the rotation paused the video; carry on once the new orientation is set up
    pausedByRotate = false;
    try { if (playerReady && gateOpen && !overlayOn) player.playVideo(); } catch (e) {}
  }
}
function goStep(i) { setupI = clamp(i, 0, setupSteps.length - 1); renderStep(); }

function renderStep() {
  const name = stepName();
  document.querySelectorAll('#setup .step').forEach(s => s.classList.toggle('active', s.dataset.step === name));
  const first = setupMode === 'first';
  const total = setupSteps.length + (first ? 1 : 0), cur = setupI + (first ? 1 : 0);   // the welcome screen counts as step 1
  const dots = $('setupDots'); dots.innerHTML = '';
  if (setupMode !== 'calibrate') {
    for (let k = 0; k < total; k++) { const d = document.createElement('i'); d.className = k < cur ? 'done' : k === cur ? 'cur' : ''; dots.appendChild(d); }
    $('setupStepOf').textContent = t('stepOf', { n: cur + 1, m: total });
  } else $('setupStepOf').textContent = t('stepCalTitle');
  $('setupBack').style.visibility = setupI > 0 ? 'visible' : 'hidden';
  $('setupClose').style.visibility = setupMode === 'rotate' ? 'hidden' : 'visible';   // after a rotation the calibration is required
  updateCamPlacement();
  ({ camera: enterCamera, place: enterPlace, calibrate: enterCalibrate, video: enterVideo, ready: enterReady })[name]();
}

/* ---- step: camera ---- */
function setCamLabel() { $('camAllowLabel').textContent = guardOn ? t('cont') : t('stepCamBtn'); }
function enterCamera() { $('camErr').textContent = ''; setCamLabel(); }
$('camAllow').onclick = async () => {
  if (guardOn) { goStep(setupI + 1); return; }
  $('camAllow').disabled = true; $('camAllowLabel').textContent = t('stepCamLoading'); $('camErr').textContent = '';
  const ok = await startGuard();
  $('camAllow').disabled = false;
  if (ok) goStep(setupI + 1);
  else { $('camErr').textContent = t('stepCamError', { msg: lastStartError }); $('camAllowLabel').textContent = t('tryAgain'); }
};

/* ---- step: place the phone ---- */
function setCheck(id, state) { const li = $(id); li.classList.toggle('ok', state === 'ok'); li.classList.toggle('warn', state === 'warn'); }
async function enterPlace() {
  $('placeErr').textContent = ''; $('placeNext').disabled = true;
  ['chkFace', 'chkDist', 'chkLight'].forEach(id => setCheck(id, ''));
  if (!guardOn) {
    const ok = await startGuard();
    if (!ok) $('placeErr').textContent = t('stepCamError', { msg: lastStartError });
    updateCamPlacement();
  }
}
$('placeNext').onclick = () => goStep(setupI + 1);
function measureLight() {
  const c = measureLight.c || (measureLight.c = document.createElement('canvas'));
  c.width = 32; c.height = 24;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage($('cam'), 0, 0, 32, 24);
  const d = g.getImageData(0, 0, 32, 24).data;
  let s = 0; for (let i = 0; i < d.length; i += 4) s += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
  return s / (d.length / 4);
}

/* ---- step: calibrate ---- */
function showCal(name) { document.querySelectorAll('#setup .cs').forEach(c => c.classList.toggle('active', c.dataset.cs === name)); }
function enterCalibrate() {
  calibRun = null;
  const o = t(curOrient());
  $('calDoneNext').textContent = t(setupMode === 'calibrate' || setupI >= setupSteps.length - 1 ? 'done' : 'cont');
  $('calFailText').textContent = t('calFailText');
  document.querySelectorAll('.calSkip').forEach(b => { b.style.display = (setupMode === 'session' || setupMode === 'rotate') ? '' : 'none'; });
  // a child starting a meal can calibrate a new orientation; redoing a saved one needs the parent
  if (setupMode === 'session' && getCal()) { $('calSavedText').textContent = t('calSavedText', { o }); showCal('saved'); }
  else showCal('intro');
}
$('calSavedNext').onclick = () => goStep(setupI + 1);
$('calRedo').onclick = async () => { if (await requirePin()) showCal('intro'); };
$('calParentGo').onclick = async () => { if (await requirePin()) showCal('intro'); };
$('calStart').onclick = startCalRun;
$('calRetry').onclick = startCalRun;
$('calDoneNext').onclick = () => { if (setupMode === 'calibrate' || setupI >= setupSteps.length - 1) closeSetup(); else goStep(setupI + 1); };
document.querySelectorAll('.calSkip').forEach(b => { b.onclick = async () => {
  if (await requirePin()) { calSkipChecks = true; toast(t('calChecksOff')); startCalRun(); }
}; });

function movePointer(ph) { for (const id of ['calDot', 'calPointer']) { $(id).style.left = ph.x + '%'; $(id).style.top = ph.y + '%'; } }
function startCalRun() {
  if (!guardOn) { toast(t('needStartFirst')); return; }
  calibRun = { t0: performance.now(), center: [], corner: [], phase: -1 };
  movePointer(CAL_PLAN[0]); $('calBarFill').style.width = '0';
  showCal('running');
}
function calibStep(r, now) {
  const el = now - calibRun.t0;
  let acc = 0, idx = -1, inPhase = 0;
  for (let k = 0; k < CAL_PLAN.length; k++) {
    if (el < acc + CAL_PLAN[k].ms) { idx = k; inPhase = el - acc; break; }
    acc += CAL_PLAN[k].ms;
  }
  $('calBarFill').style.width = Math.min(100, el / CAL_TOTAL * 100) + '%';
  if (idx === -1) { finishCal(); return; }
  if (idx !== calibRun.phase) { calibRun.phase = idx; movePointer(CAL_PLAN[idx]); }
  const ph = CAL_PLAN[idx];
  if (r.faceOk && inPhase > (ph.kind === 'center' ? 500 : 350)) {   // give the eyes a moment to arrive
    (ph.kind === 'center' ? calibRun.center : calibRun.corner).push({ yaw: r.yaw, pitch: r.pitch, eye: r.eyeDown });
  }
}
/* the centre gives the normal pose; the corners show how far the eyes and head move while still watching the video */
function computeCal(run) {
  if (run.center.length < 12) return null;
  const med = k => median(run.center.map(s => s[k]));
  const base = { yaw: med('yaw'), pitch: med('pitch'), eyeDown: med('eye') };
  let dy = 0, dp = 0, de = 0;
  for (const s of run.corner) {
    dy = Math.max(dy, Math.abs(s.yaw - base.yaw));
    dp = Math.max(dp, s.pitch - base.pitch);
    de = Math.max(de, s.eye - base.eyeDown);
  }
  return Object.assign(base, {
    tolYaw: clamp(dy * 1.4 + 0.04, 0.10, 0.25),
    tolPitch: clamp(dp * 1.3 + 0.03, 0.05, 0.12),
    tolEye: clamp(de * 1.3 + 0.10, 0.20, 0.40)
  });
}
/* a child can calibrate on their own, so the result must look like someone watching the screen */
function calPlausible(c, run) {
  if (Math.abs(c.yaw - 0.5) > 0.3 || c.pitch > 0.82 || c.eyeDown > 0.6) return false;   // head turned far away or looking down
  if (c.tolYaw >= 0.25 || c.tolPitch >= 0.12 || c.tolEye >= 0.40) return false;           // looked all over the place
  if (run.corner.length < 8) return false;
  const rg = k => { const v = run.corner.map(s => s[k]); return Math.max(...v) - Math.min(...v); };
  return rg('yaw') >= 0.015 || rg('pitch') >= 0.015 || rg('eye') >= 0.03;                   // the eyes or head followed the pointer
}
function finishCal() {
  const run = calibRun; calibRun = null;
  const c = computeCal(run);
  if (!c) { $('calFailText').textContent = t('calFailText'); showCal('fail'); return; }
  if ((setupMode === 'session' || setupMode === 'rotate') && !calSkipChecks && !calPlausible(c, run)) {
    $('calFailText').textContent = t('calCheckFail'); showCal('fail'); return;
  }
  setCal(c); updateCalBtn();
  $('calDoneText').textContent = t('calDoneText', { o: t(curOrient()) });
  showCal('done');
}

/* ---- step: choose a video ---- */
function enterVideo() {
  const list = allVideos();
  if (!list.some(v => v.id === setupVideo) && list.length) setupVideo = list[0].id;
  renderVideoPicker($('setupVideos'), { selected: setupVideo, onPick: id => { setupVideo = id; } });
}
$('videoNext').onclick = () => goStep(setupI + 1);

/* ---- step: ready ---- */
function enterReady() {
  const v = videoInfo(setupVideo), box = $('readyVideo'); box.innerHTML = '';
  const img = document.createElement('img'); img.src = thumbUrl(v.id); img.alt = v.title; box.appendChild(img);
}
$('readyGo').onclick = () => {
  S.onboarded = true; S.video = setupVideo; saveS();
  closeSetup(); playVideo(setupVideo);
};

/* ---- navigation ---- */
$('setupBack').onclick = () => { calibRun = null; goStep(setupI - 1); };
$('setupClose').onclick = () => closeSetup();

/* called from the camera loop on every frame while the setup is open */
function setupTick(r, now) {
  if (stepName() === 'place') {
    setCheck('chkFace', r.faceOk ? 'ok' : '');
    let dist = '', txt = t('chkDist');
    if (r.face) {
      if (r.faceW > 0.8) { dist = 'warn'; txt = t('chkDistNear'); }
      else if (r.faceW < 0.22) { dist = 'warn'; txt = t('chkDistFar'); }
      else dist = 'ok';
    }
    setCheck('chkDist', dist); $('chkDistText').textContent = txt;
    if (now - lightT > 500) {
      lightT = now;
      const ok = measureLight() >= 70;
      setCheck('chkLight', ok ? 'ok' : 'warn'); $('chkLightText').textContent = ok ? t('chkLight') : t('chkLightLow');
    }
    $('placeNext').disabled = !(faceOkMs >= 1000);
  }
  if (calibRun) calibStep(r, now);
}
