/* Parent settings sheet: tabs, inputs that save as you change them, video link and search. */
let settingsOpen = false, activeTab = 'general';

function openSettings() {
  settingsOpen = true;
  $('settings').classList.add('open');
  fillSettings();
  selectTab(activeTab);
}
function closeSettings() {
  settingsOpen = false;
  $('settings').classList.remove('open');
  updateCamPlacement();
}
function selectTab(name) {
  activeTab = name;
  document.querySelectorAll('#tabs .tab').forEach(b => {
    b.classList.toggle('active', b.dataset.tab === name);
    if (b.dataset.tab === name && b.scrollIntoView) b.scrollIntoView({ block: 'nearest', inline: 'center' });
  });
  document.querySelectorAll('.pane').forEach(p => p.classList.toggle('active', p.id === 'pane-' + name));
  if (name === 'videos') loadTrending();
  if (name === 'chew') updateChewUI(guardOn);
  updateCamPlacement();
}
function updateCalBtn() { $('calLabel').textContent = getCal() ? t('recalibrate') : t('calibrate'); }
function markTheme() { document.querySelectorAll('#themeSeg button').forEach(b => b.classList.toggle('active', b.dataset.theme === (S.theme || 'default'))); }
function fillSettings() {
  $('sLimit').value = S.limit; $('sResume').value = S.resume; $('sGrace').value = S.grace;
  $('sSens').value = S.sens; $('sensVal').textContent = S.sens;
  $('sChew').value = S.chew; $('chewSensVal').textContent = S.chew;
  $('sKey').value = S.key;
  markTheme(); updateCalBtn();
}

/* numbers and sliders save as soon as they change */
function bindNum(id, key, after) {
  $(id).addEventListener('input', () => {
    const v = parseFloat($(id).value);
    if (!(v > 0)) return;
    S[key] = v; saveS(); if (after) after(v);
  });
}
bindNum('sLimit', 'limit');
bindNum('sResume', 'resume');
bindNum('sGrace', 'grace');
bindNum('sSens', 'sens', v => { $('sensVal').textContent = v; });
bindNum('sChew', 'chew', v => { $('chewSensVal').textContent = v; });

$('themeSeg').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  S.theme = b.dataset.theme; saveS(); applyTheme(); markTheme();
});
$('tabs').addEventListener('click', e => { const b = e.target.closest('.tab'); if (b) selectTab(b.dataset.tab); });
$('closeSet').onclick = closeSettings;
$('changePin').onclick = async () => {
  if (await requirePin()) { if (await setupPin({ title: t('pinNewTitle') })) toast(t('pinSaved')); }
};
$('calBtn').onclick = () => {
  if (!guardOn) { toast(t('needStartFirst')); return; }
  closeSettings(); openSetup('calibrate');
};
$('clearCal').onclick = () => { setCal(null); updateCalBtn(); toast(t('calCleared')); };
$('testBtn').onclick = () => { closeSettings(); showOverlay(); };
$('chewReset').onclick = () => resetChew();

/* ---------- videos: link, search, trending (parent only) ---------- */
function extractId(txt) {
  const m = txt.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([A-Za-z0-9_-]{11})/);
  if (m) return m[1];
  return /^[A-Za-z0-9_-]{11}$/.test(txt) ? txt : null;
}
function playFromSettings(id) { S.video = id; saveS(); closeSettings(); playVideo(id); }
function renderResults(items) {
  const g = $('grid'); g.innerHTML = '';
  items.forEach(v => {
    const c = document.createElement('div'); c.className = 'vcard';
    const img = document.createElement('img'); img.loading = 'lazy'; img.src = v.thumb; img.alt = '';
    const d = document.createElement('div'); d.append(document.createTextNode(v.title));
    const s = document.createElement('small'); s.textContent = v.channel; d.append(s);
    c.append(img, d);
    c.onclick = () => playFromSettings(v.id);
    g.appendChild(c);
  });
}
function mapItems(arr) {
  return arr.map(i => ({
    id: typeof i.id === 'string' ? i.id : i.id.videoId,
    title: i.snippet.title, channel: i.snippet.channelTitle,
    thumb: (i.snippet.thumbnails.medium || i.snippet.thumbnails.default).url
  }));
}
async function loadTrending() {
  if (!S.key) { $('msg').textContent = t('needKeyTrending'); $('grid').innerHTML = ''; return; }
  $('msg').textContent = t('loadingTrending');
  try {
    const r = await fetch('https://www.googleapis.com/youtube/v3/videos?part=snippet&chart=mostPopular&maxResults=16&videoEmbeddable=true&key=' + encodeURIComponent(S.key));
    const j = await r.json();
    if (j.error) throw new Error(j.error.message);
    renderResults(mapItems(j.items)); $('msg').textContent = t('trending');
  } catch (e) { $('msg').textContent = t('trendingFailed', { msg: e.message }); }
}
async function doSearch() {
  const q = $('q').value.trim(); if (!q) return;
  const id = extractId(q);
  if (id) { playFromSettings(id); return; }
  if (!S.key) { $('msg').textContent = t('needKeySearch'); return; }
  $('msg').textContent = t('searching');
  try {
    const r = await fetch('https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoEmbeddable=true&maxResults=16&q=' + encodeURIComponent(q) + '&key=' + encodeURIComponent(S.key));
    const j = await r.json();
    if (j.error) throw new Error(j.error.message);
    renderResults(mapItems(j.items)); $('msg').textContent = t('resultsFor', { q });
  } catch (e) { $('msg').textContent = t('searchFailed', { msg: e.message }); }
}
$('goBtn').onclick = doSearch;
$('q').addEventListener('keydown', e => { if (e.key === 'Enter') doSearch(); });
$('sKey').addEventListener('change', () => { S.key = $('sKey').value.trim(); saveS(); loadTrending(); });
$('linkBtn').onclick = () => {
  const id = extractId($('linkIn').value.trim());
  if (id) { $('linkIn').value = ''; playFromSettings(id); } else toast('Not a YouTube link');
};
