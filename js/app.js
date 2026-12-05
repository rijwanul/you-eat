/* Main app: YouTube player, face gate, eating guard, chew timer and calibration. */

/* ---------- face gate: the video only plays while the whole face is visible ---------- */
let guardOn = false, camStarting = false, gateOpen = false, pausedByGate = false;
let faceOkMs = 0, faceLostMs = 0, camStream = null;

function showGate() {
  let title, text, btn = null;
  if (camStarting) { title = t('gateStartingTitle'); text = t('gateStartingText'); }
  else if (!guardOn) { title = t('gateNeedCamTitle'); text = t('gateNeedCamText'); btn = t('gateStartBtn'); }
  else { title = t('gateShowFaceTitle'); text = t('gateShowFaceText'); btn = t('gateStopBtn'); }
  $('gateTitle').textContent = title; $('gateText').textContent = text;
  $('gateBtn').style.display = btn ? '' : 'none';
  if (btn) $('gateBtnLabel').textContent = btn;
  $('gate').classList.add('show');
  updateCamPlacement();
}
function refreshGate() { if ($('gate').classList.contains('show')) showGate(); }
function hideGate() { $('gate').classList.remove('show'); updateCamPlacement(); }
function openGate() {
  gateOpen = true; hideGate();
  if (pausedByGate && !overlayOn && playerReady) { player.unMute(); player.playVideo(); }
  pausedByGate = false;
}
function closeGate() {
  gateOpen = false;
  if (isPlaying()) { player.pauseVideo(); pausedByGate = true; }
  showGate();
}
$('gateBtn').onclick = async () => {
  if (guardOn) { if (await requirePin()) stopGuard(); } else openSetup(S.onboarded ? 'session' : 'first');
};

/* The camera preview is parked invisibly most of the time, so the face tracker keeps getting frames.
   It is shown on the gate screen and in Settings > Camera. */
function updateCamPlacement() {
  const cam = $('cam');
  let target = null;
  if (camStream) {
    if (setupCamWanted()) target = $('setupCamSlot');
    else if (settingsOpen && activeTab === 'camera') target = $('setCamSlot');
    else if ($('gate').classList.contains('show')) target = $('gateCamSlot');
  }
  $('gateCamSlot').classList.toggle('on', !!target && target.id === 'gateCamSlot');
  $('setupCamSlot').classList.toggle('on', !!target && target.id === 'setupCamSlot');
  $('gateIcon').style.display = (target && target.id === 'gateCamSlot') ? 'none' : '';
  $('camOffText').style.display = camStream ? 'none' : '';
  const dest = target || document.body;
  if (cam.parentNode !== dest) { dest.appendChild(cam); if (camStream) cam.play().catch(() => {}); }
  cam.classList.toggle('shown', !!target);
  cam.classList.toggle('parked', !target);
}

/* ---------- YouTube player ---------- */
let player = null, playerReady = false, pendingId = S.video;
const ytTag = document.createElement('script');
ytTag.src = 'https://www.youtube.com/iframe_api';
document.head.appendChild(ytTag);
window.onYouTubeIframeAPIReady = () => {
  player = new YT.Player('player', {
    videoId: pendingId,
    playerVars: { playsinline: 1, rel: 0, modestbranding: 1 },
    events: {
      onReady: () => { playerReady = true; },
      onStateChange: e => {
        if (e.data === YT.PlayerState.PLAYING && !gateOpen) { player.pauseVideo(); pausedByGate = true; showGate(); }
        if (e.data === YT.PlayerState.ENDED) { pickerPaused = false; showPicker(t('pickerEnded')); try { player.stopVideo(); } catch (err) {} }
      },
      onError: () => { pickerPaused = false; showPicker(t('pickerError')); }
    }
  });
};
function playVideo(id) {
  pendingId = id;
  if (playerReady) { player.loadVideoById(id); player.unMute(); }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function isPlaying() {
  return playerReady && player.getPlayerState && player.getPlayerState() === YT.PlayerState.PLAYING;
}

/* ---------- the app's own picker (the child chooses here; YouTube's suggestions never show) ---------- */
let pickerPaused = false;
function showPicker(msg) {
  if (isPlaying()) { player.pauseVideo(); pickerPaused = true; }
  $('pickerMsg').textContent = msg || '';
  renderVideoPicker($('pickerBox'), { selected: S.video, onPick: chooseVideo, keepSelection: false });
  $('picker').classList.add('show');
}
function hidePicker() {
  $('picker').classList.remove('show');
  if (pickerPaused && gateOpen && !overlayOn && playerReady) player.playVideo();
  pickerPaused = false;
}
function chooseVideo(id) {
  pickerPaused = false; S.video = id; saveS();
  $('picker').classList.remove('show');
  playVideo(id);
}
$('pickBtn').onclick = () => showPicker('');
$('pickerClose').onclick = hidePicker;

/* ---------- eat screen ---------- */
let overlayOn = false, lookMs = 0, awayMs = 0;
function showOverlay() {
  if (overlayOn) return; overlayOn = true;
  if (playerReady) { player.pauseVideo(); player.mute(); }
  $('overlay').classList.add('show');
  awayMs = 0;
}
function hideOverlay() {
  if (!overlayOn) return; overlayOn = false;
  $('overlay').classList.remove('show');
  if (playerReady) { player.unMute(); if (gateOpen) player.playVideo(); }
  lookMs = 0; awayMs = 0;
}
$('resumeBtn').onclick = async () => { if (await requirePin()) hideOverlay(); };

/* ---------- chew timer ---------- */
const chew = makeChewDetector();
let chewTotalMs = 0, chewStreakMs = 0, chewCount = 0;
function fmtTime(ms) { const s = Math.floor(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
function updateChewUI(on) {
  $('cStreak').textContent = Math.floor(chewStreakMs / 1000) + 's';
  $('cTotal').textContent = fmtTime(chewTotalMs);
  $('cCount').textContent = chewCount;
  $('cRate').textContent = chewTotalMs > 5000 ? Math.round(chewCount / (chewTotalMs / 60000)) : 0;
  $('chewDot').className = 'dot ' + (on && chew.chewing ? 'on' : '');
  $('chewText').textContent = !on ? t('chewStartHint') : (chew.chewing ? t('chewing') : t('notChewing'));
  drawChew();
}
function drawChew() {
  const c = $('chewGraph'), g = c.getContext('2d'), w = c.width, h = c.height;
  g.clearRect(0, 0, w, h);
  const b = chew.samples, th = S.chew * 0.3;
  let m = th * 3; for (const p of b) m = Math.max(m, Math.abs(p.d));
  const yOf = d => h / 2 - d / m * (h / 2 - 6);
  g.strokeStyle = '#8a91a0'; g.lineWidth = 1; g.setLineDash([4, 4]);
  g.beginPath(); g.moveTo(0, yOf(th)); g.lineTo(w, yOf(th)); g.moveTo(0, yOf(-th)); g.lineTo(w, yOf(-th)); g.stroke();
  g.setLineDash([]);
  if (b.length < 2) return;
  const t1 = b[b.length - 1].t, t0 = t1 - 3000;
  g.strokeStyle = chew.chewing ? '#3ecf8e' : '#9aa1ae'; g.lineWidth = 2; g.beginPath();
  b.forEach((p, i) => { const x = (p.t - t0) / 3000 * w, y = yOf(p.d); i ? g.lineTo(x, y) : g.moveTo(x, y); });
  g.stroke();
}
function resetChew() { chewTotalMs = 0; chewStreakMs = 0; chewCount = 0; chew.reset(); updateChewUI(guardOn); }

/* ---------- camera + MediaPipe ---------- */
let landmarker = null, wakeLock = null, lastT = 0, loopTimer = null, fps = 0, lastStartError = '';
const TICK = 100;

async function startGuard() {
  if (guardOn) return true;
  if (camStarting) return false;
  camStarting = true; showGate();
  $('statusText').textContent = t('loadingModel');
  try {
    if (!landmarker) {
      const vision = await import(new URL('vendor/mediapipe/vision_bundle.mjs', document.baseURI).href);
      const fileset = await vision.FilesetResolver.forVisionTasks('vendor/mediapipe/wasm');
      landmarker = await vision.FaceLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: 'models/face_landmarker.task' },
        runningMode: 'VIDEO', numFaces: 1, outputFaceBlendshapes: true
      });
    }
    camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
    const cam = $('cam'); cam.srcObject = camStream; await cam.play();
    try { wakeLock = await navigator.wakeLock.request('screen'); } catch (e) {}
    guardOn = true; camStarting = false;
    lookMs = 0; awayMs = 0; faceOkMs = 0; faceLostMs = 0; lastT = performance.now(); fps = 0;
    chew.reset(); chewStreakMs = 0;
    $('guardLabel').textContent = t('stop');
    showGate();   // shows the preview until the whole face is in view
  } catch (e) {
    camStarting = false;
    $('statusText').textContent = t('startFailed', { msg: e.message });
    lastStartError = e.message;
    refreshGate();
    return false;
  }
  loopTimer = setInterval(tick, TICK);
  return true;
}
function stopGuard() {
  guardOn = false; clearInterval(loopTimer);
  if (camStream) camStream.getTracks().forEach(tr => tr.stop());
  camStream = null;
  if (wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; }
  $('guardLabel').textContent = t('start');
  $('statusText').textContent = t('guardOff'); $('dot').className = 'dot';
  $('bar-fill').style.width = '0'; $('debug').textContent = '';
  chewStreakMs = 0; chew.reset(); updateChewUI(false); $('calHint').style.display = 'none';
  if (gateOpen) {   // only interrupt the screen if a video was actually playing
    gateOpen = false;
    if (isPlaying()) { player.pauseVideo(); pausedByGate = true; showGate(); }
  } else refreshGate();
  updateCamPlacement();
}
$('guardBtn').onclick = async () => {
  if (curOrient() === 'landscape' && document.fullscreenEnabled && !document.fullscreenElement) document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
  if (guardOn) { if (await requirePin()) stopGuard(); } else openSetup(S.onboarded ? 'session' : 'first');
};

function bs(res, name) {
  const c = res.faceBlendshapes && res.faceBlendshapes[0] && res.faceBlendshapes[0].categories;
  const f = c && c.find(x => x.categoryName === name); return f ? f.score : 0;
}
function detect() {
  const cam = $('cam'), vw = cam.videoWidth || 640, vh = cam.videoHeight || 480;
  const res = landmarker.detectForVideo(cam, performance.now());
  if (!res.faceLandmarks || !res.faceLandmarks.length) return { face: false, faceOk: false, looking: false, sig: null, info: 'no face' };
  const L = res.faceLandmarks[0];
  // whole face must be inside the frame and not tiny
  let minX = 1, maxX = 0, minY = 1, maxY = 0;
  for (const p of L) { if (p.x < minX) minX = p.x; if (p.x > maxX) maxX = p.x; if (p.y < minY) minY = p.y; if (p.y > maxY) maxY = p.y; }
  const faceOk = minX > 0.01 && maxX < 0.99 && minY > 0.01 && maxY < 0.99 && (maxX - minX) > 0.18;
  const nose = L[1], left = L[234], right = L[454], top = L[10], chin = L[152];
  const yaw = (nose.x - left.x) / (right.x - left.x);
  const pitch = (nose.y - top.y) / (chin.y - top.y);
  const eyeDown = (bs(res, 'eyeLookDownLeft') + bs(res, 'eyeLookDownRight')) / 2;
  const jaw = bs(res, 'jawOpen');
  const cal = getCal();
  let looking;
  if (cal) looking = faceOk && Math.abs(yaw - cal.yaw) <= (cal.tolYaw || 0.15) && pitch <= cal.pitch + (cal.tolPitch || 0.06) && eyeDown <= cal.eyeDown + (cal.tolEye || 0.25);
  else looking = faceOk && yaw > 0.2 && yaw < 0.8 && pitch <= S.sens && eyeDown <= 0.7;
  // jaw signal: chin-to-nose distance relative to eye distance (works with a closed mouth), plus jawOpen
  const e1 = L[33], e2 = L[263];
  const eyeD = Math.hypot((e1.x - e2.x) * vw, (e1.y - e2.y) * vh) || 1;
  const chinD = Math.hypot((chin.x - nose.x) * vw, (chin.y - nose.y) * vh);
  const sig = chinD / eyeD + 0.5 * jaw;
  return {
    face: true, faceOk, looking, sig, yaw, pitch, eyeDown, faceW: maxX - minX,
    info: 'yaw ' + yaw.toFixed(2) + ' pitch ' + pitch.toFixed(2) + ' eyeDown ' + eyeDown.toFixed(2) + ' jaw ' + jaw.toFixed(2) +
      (cal ? ' | cal(' + curOrient() + ') yaw ' + cal.yaw.toFixed(2) + ' pitch ' + cal.pitch.toFixed(2) + ' eyeDown ' + cal.eyeDown.toFixed(2) : ' | not calibrated for ' + curOrient())
  };
}

function tick() {
  if (!guardOn || !landmarker) return;
  const now = performance.now(), dt = now - lastT; lastT = now;
  fps = fps ? fps * 0.9 + (1000 / dt) * 0.1 : 1000 / dt;
  let r;
  try { r = detect(); } catch (e) { $('debug').textContent = 'detect error: ' + e.message; return; }
  $('cam').classList.toggle('ok', r.faceOk);

  // face gate
  if (r.faceOk) { faceOkMs += dt; faceLostMs = 0; if (!gateOpen && faceOkMs >= 800) openGate(); }
  else { faceLostMs += dt; faceOkMs = 0; if (gateOpen && faceLostMs >= S.grace * 1000) closeGate(); }

  // chew timer
  if (r.faceOk && r.sig !== null) {
    const cr = chew.push(now, r.sig, S.chew);
    chewCount += cr.newChews;
    if (cr.chewing) { chewTotalMs += dt; chewStreakMs += dt; } else { chewStreakMs = 0; }
  } else {
    chewStreakMs = 0;
    if (faceLostMs > 1000) chew.reset();
  }
  if (settingsOpen && activeTab === 'chew') updateChewUI(true);
  if (settingsOpen && activeTab === 'camera') {
    $('debug').textContent = r.info + ' | chew amp ' + chew.amp.toFixed(3) + ' (min ' + S.chew + ') | ' + fps.toFixed(0) + ' fps' + (r.face && !r.faceOk ? ' | face cut off' : '');
  }

  if (trainActive) { trainTick(r, now, dt); return; }
  if (setupActive) { setupTick(r, now); if (calibActive()) return; }

  const looking = r.looking;
  $('dot').className = 'dot ' + (looking ? 'on' : 'away');
  $('calHint').style.display = getCal() ? 'none' : '';

  if (overlayOn) {
    if (!looking) awayMs += dt; else awayMs = 0;
    $('statusText').innerHTML = '<b>' + t('eatTime') + '</b> ' + t('lookAwayMore', { n: Math.max(0, S.resume - awayMs / 1000).toFixed(0) });
    if (awayMs >= S.resume * 1000) hideOverlay();
    return;
  }
  if (!gateOpen) {
    lookMs = 0;
    $('statusText').textContent = r.faceOk ? t('faceFoundSoon') : t('showFaceToPlay');
    return;
  }
  if (!isPlaying()) { $('statusText').textContent = t('waitingVideo'); return; }
  if (looking) { lookMs += dt; awayMs = 0; }
  else { awayMs += dt; if (awayMs > 1500) lookMs = 0; }
  $('bar-fill').style.width = Math.min(100, lookMs / (S.limit * 1000) * 100) + '%';
  $('statusText').textContent = looking ? t('watchingFor', { s: Math.floor(lookMs / 1000), max: S.limit }) : t('lookingAway');
  if (lookMs >= S.limit * 1000) showOverlay();
}
document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState === 'visible' && guardOn && !wakeLock) {
    try { wakeLock = await navigator.wakeLock.request('screen'); } catch (e) {}
  }
});

/* ---------- start-up ---------- */
$('lockBtn').onclick = async () => { if (await requirePin()) openSettings(); };
$('welcomeBtn').onclick = async () => {
  if (await setupPin({ cancelable: false })) { $('welcome').classList.remove('show'); openSetup('first'); }
};
function boot() {
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {});
  applyStrings(); applyTheme();
  $('statusText').textContent = t('guardOff');
  updateChewUI(false); updateCalBtn();
  if (!hasPin()) $('welcome').classList.add('show');
  try { if (window.lucide) lucide.createIcons(); } catch (e) {}
}
boot();


/* ---------- rotation: the camera sits somewhere else, so the new orientation needs its own calibration ---------- */
function onRotate() {
  bumpUI();
  setTimeout(() => {
    updateCamPlacement();
    if (!guardOn || !S.onboarded || setupActive || trainActive || getCal()) return;   // a calibrated orientation just continues; the face gate still applies
    try { if (isPlaying()) { player.pauseVideo(); pausedByRotate = true; } } catch (e) {}
    openSetup('rotate');
  }, 400);
}
if (window.matchMedia) { const mq = matchMedia('(orientation: landscape)'); (mq.addEventListener ? mq.addEventListener('change', onRotate) : mq.addListener(onRotate)); }

/* ---------- landscape: controls float over the video and fade out while it plays ---------- */
let lastBump = performance.now();
function bumpUI() { lastBump = performance.now(); document.body.classList.remove('ui-idle'); }
setInterval(() => { if (performance.now() - lastBump > 4000 && guardOn && isPlaying() && !settingsOpen) document.body.classList.add('ui-idle'); }, 1000);
['pointerdown', 'pointermove', 'keydown'].forEach(ev => document.addEventListener(ev, bumpUI, { passive: true }));
$('wake').addEventListener('pointerdown', bumpUI);
