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
  if (name === 'videos') { renderLibrary(); loadTrending(); }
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

/* ---------- videos: library, add by link, search and trending (parent only) ---------- */
const OEMBED = 'https://www.youtube.com/oembed?format=json&url=';
function extractId(txt) {
  const m = txt.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([A-Za-z0-9_-]{11})/);
  if (m) return m[1];
  return /^[A-Za-z0-9_-]{11}$/.test(txt) ? txt : null;
}
function iconBtn(icon, aria, onClick) {
  const b = document.createElement('button'); b.setAttribute('aria-label', aria);
  const i = document.createElement('i'); i.setAttribute('data-lucide', icon); b.appendChild(i);
  b.onclick = onClick; return b;
}
function renderLibrary() {
  const box = $('library'); box.innerHTML = '';
  SUGGESTED.concat(customVideos()).forEach(v => {
    const custom = v.group === 'added', hidden = S.hidden.includes(v.id);
    const row = document.createElement('div'); row.className = 'libitem' + (hidden ? ' off' : '');
    const img = document.createElement('img'); img.src = thumbUrl(v.id); img.alt = ''; img.loading = 'lazy';
    const meta = document.createElement('div'); meta.className = 'meta'; meta.append(document.createTextNode(v.title));
    const sm = document.createElement('small'); sm.textContent = (v.channel ? v.channel + ' · ' : '') + t(GROUP_KEY[v.group]); meta.appendChild(sm);
    row.append(img, meta);
    if (custom) {
      row.appendChild(iconBtn('trash-2', t('removeAria'), () => { S.custom = S.custom.filter(c => c.id !== v.id); saveS(); renderLibrary(); toast(t('removed')); }));
    } else {
      row.appendChild(iconBtn(hidden ? 'eye-off' : 'eye', t(hidden ? 'showAria' : 'hideAria'), () => {
        S.hidden = hidden ? S.hidden.filter(x => x !== v.id) : S.hidden.concat(v.id); saveS(); renderLibrary(); toast(t(hidden ? 'shownToast' : 'hiddenToast'));
      }));
    }
    box.appendChild(row);
  });
  icons();
}
/* adds a video to the kids' list; videos that do not allow embedding are refused */
async function addVideo(id, title, channel) {
  if (SUGGESTED.some(v => v.id === id)) {
    if (S.hidden.includes(id)) { S.hidden = S.hidden.filter(x => x !== id); saveS(); renderLibrary(); toast(t('shownToast')); } else toast(t('alreadyThere'));
    return false;
  }
  if (S.custom.some(c => c.id === id)) { toast(t('alreadyThere')); return false; }
  const info = { title: title || '', channel: channel || '' };
  try {
    const r = await fetch(OEMBED + encodeURIComponent('https://www.youtube.com/watch?v=' + id));
    if (r.status === 401 || r.status === 403) { toast(t('noEmbed')); return false; }
    if (r.status === 404 || r.status === 400) { toast(t('notYT')); return false; }
    if (r.ok) { const j = await r.json(); info.title = info.title || j.title; info.channel = info.channel || j.author_name; }
  } catch (e) { /* offline or blocked: add it with a plain name */ }
  S.custom.push({ id, title: info.title || 'My video', channel: info.channel });
  saveS(); renderLibrary(); toast(t('added'));
  return true;
}
function renderResults(items) {
  const g = $('grid'); g.innerHTML = '';
  items.forEach(v => {
    const c = document.createElement('div'); c.className = 'vcard';
    const img = document.createElement('img'); img.loading = 'lazy'; img.src = v.thumb; img.alt = '';
    const d = document.createElement('div'); d.append(document.createTextNode(v.title));
    const s = document.createElement('small'); s.textContent = v.channel; d.append(s);
    const add = document.createElement('span'); add.className = 'add'; add.textContent = '+ ' + t('addBtn'); d.append(add);
    c.append(img, d);
    c.onclick = () => addVideo(v.id, v.title, v.channel);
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
  if (id) { addVideo(id); return; }
  if (!S.key) { $('msg').textContent = t('needKeySearch'); return; }
  $('msg').textContent = t('searching');
  try {
    const r = await fetch('https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoEmbeddable=true&safeSearch=strict&maxResults=16&q=' + encodeURIComponent(q) + '&key=' + encodeURIComponent(S.key));
    const j = await r.json();
    if (j.error) throw new Error(j.error.message);
    renderResults(mapItems(j.items)); $('msg').textContent = t('resultsFor', { q });
  } catch (e) { $('msg').textContent = t('searchFailed', { msg: e.message }); }
}
$('goBtn').onclick = doSearch;
$('q').addEventListener('keydown', e => { if (e.key === 'Enter') doSearch(); });
$('sKey').addEventListener('change', () => { S.key = $('sKey').value.trim(); saveS(); loadTrending(); });
$('linkBtn').onclick = async () => {
  const id = extractId($('linkIn').value.trim());
  if (!id) { toast(t('notYT')); return; }
  if (await addVideo(id)) $('linkIn').value = '';
};
