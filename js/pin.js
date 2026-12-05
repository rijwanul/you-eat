/* Parental code pad: pinPrompt() asks for 4 digits, requirePin() verifies, setupPin() sets a new one. */
let pinFails = 0, pinLockUntil = 0;

function pinPrompt({ title, sub, cancelable = true, locked = false }) {
  return new Promise(resolve => {
    const el = $('pin'), dots = $('pinDots');
    $('pinTitle').textContent = title; $('pinSub').textContent = sub || '';
    $('pinCancel').style.display = cancelable ? '' : 'none';
    el.classList.add('show');
    let v = '';
    const draw = () => dots.querySelectorAll('i').forEach((d, i) => d.classList.toggle('on', i < v.length));
    draw();
    function finish(val) {
      el.classList.remove('show');
      $('pinKeys').onclick = null; $('pinCancel').onclick = null; document.removeEventListener('keydown', onKey);
      resolve(val);
    }
    function press(k) {
      if (locked) return;
      if (k === 'del') v = v.slice(0, -1); else if (v.length < 4) v += k;
      draw();
      if (v.length === 4) setTimeout(() => finish(v), 130);
    }
    function onKey(e) {
      if (/^[0-9]$/.test(e.key)) press(e.key);
      else if (e.key === 'Backspace') press('del');
      else if (e.key === 'Escape' && cancelable) finish(null);
    }
    $('pinKeys').onclick = e => { const b = e.target.closest('button'); if (b) press(b.dataset.k); };
    $('pinCancel').onclick = () => finish(null);
    document.addEventListener('keydown', onKey);
  });
}

async function requirePin() {
  let msg = t('pinEnterSub');
  for (;;) {
    const wait = Math.ceil((pinLockUntil - Date.now()) / 1000);
    if (wait > 0) {
      await pinPrompt({ title: t('pinLockedTitle'), sub: t('pinLockedSub', { n: wait }), locked: true });
      return false;
    }
    const pin = await pinPrompt({ title: t('pinEnterTitle'), sub: msg });
    if (pin === null) return false;
    if (await checkPin(pin)) { pinFails = 0; return true; }
    pinFails++;
    $('pinDots').classList.add('shake'); setTimeout(() => $('pinDots').classList.remove('shake'), 400);
    if (pinFails >= 5) { pinFails = 0; pinLockUntil = Date.now() + 30000; }
    msg = t('pinWrong');
  }
}

async function setupPin({ cancelable = true, title } = {}) {
  let sub = t('pinSetSub');
  for (;;) {
    const a = await pinPrompt({ title: title || t('pinSetTitle'), sub, cancelable });
    if (a === null) return false;
    const b = await pinPrompt({ title: t('pinConfirmTitle'), sub: t('pinConfirmSub'), cancelable });
    if (b === null) return false;
    if (a === b) { await savePin(a); return true; }
    sub = t('pinMismatch');
  }
}
