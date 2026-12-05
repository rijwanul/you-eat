/* CHEW-DETECTOR-START */
function makeChewDetector() {
  let buf = [], events = [], ema = null, base = null, lastT = null, phase = 0, state = false, lastGood = 0, amp = 0;
  const WIN = 4000, HOLD = 2000;
  return {
    get samples() { return buf; },
    get chewing() { return state; },
    get amp() { return amp; },
    reset() { buf = []; events = []; ema = null; base = null; lastT = null; phase = 0; state = false; lastGood = 0; amp = 0; },
    // t in ms, v = jaw signal, minAmp = smallest peak-to-peak movement to count
    push(t, v, minAmp) {
      const dt = lastT === null ? 100 : Math.min(Math.max(t - lastT, 1), 500); lastT = t;
      ema = ema === null ? v : ema + 0.6 * (v - ema);
      base = base === null ? ema : base + (1 - Math.exp(-dt / 1000)) * (ema - base);
      const d = ema - base;
      buf.push({ t, v: ema, d });
      while (buf.length && t - buf[0].t > WIN) buf.shift();
      while (events.length && t - events[0] > WIN) events.shift();
      let lo = 1e9, hi = -1e9;
      for (const b of buf) { if (t - b.t <= 3000) { if (b.d < lo) lo = b.d; if (b.d > hi) hi = b.d; } }
      amp = hi - lo;
      const h = minAmp * 0.3;
      let crossedNow = false;
      if (phase <= 0 && d > h) { phase = 1; events.push(t); crossedNow = true; }
      else if (phase >= 0 && d < -h) { phase = -1; }
      let ok = false;
      if (events.length >= 3 && amp < 0.6) {
        const iv = [];
        for (let i = 1; i < events.length; i++) iv.push(events[i] - events[i - 1]);
        const mean = iv.reduce((a, b) => a + b, 0) / iv.length;
        const sd = Math.sqrt(iv.reduce((a, b) => a + (b - mean) * (b - mean), 0) / iv.length);
        ok = mean >= 350 && mean <= 1500 && sd / mean < 0.5;
      }
      let newChews = 0;
      if (ok) {
        lastGood = t;
        if (!state) { state = true; newChews = events.length; }
        else if (crossedNow) newChews = 1;
      } else if (state && t - lastGood > HOLD) {
        state = false;
      } else if (state && crossedNow) {
        newChews = 1;
      }
      return { chewing: state, newChews, amp };
    }
  };
}
/* CHEW-DETECTOR-END */
