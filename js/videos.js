/* Video library: 12 suggested kids' videos (4 general, 4 Bengali, 4 Islamic), plus videos a parent adds.
   Every suggested video was checked to allow embedding. Parents can hide any of them in Settings. */
const SUGGESTED = [
  { id: 'XqZsoesa55w', title: 'Baby Shark Dance', channel: 'Pinkfong', group: 'general' },
  { id: 'wV3N-wCRL2k', title: 'Wheels on the Bus and more', channel: 'CoComelon', group: 'general' },
  { id: 'wk4KHNJjpjQ', title: 'Twinkle Twinkle Little Star and more', channel: 'Super Simple Songs', group: 'general' },
  { id: 'tFoUuFq3vHw', title: 'Five Little Ducks and more', channel: 'Little Baby Bum', group: 'general' },

  { id: 'a6yrf-7SFGU', title: 'Aye Aye Chand Mama', channel: 'Jugnu Kids Bangla', group: 'bengali' },
  { id: '4oz8z78C3UA', title: 'Lichu Chor', channel: 'GuguBaa', group: 'bengali' },
  { id: '9DKq-mIn9E4', title: 'Holde Pakhir Biye', channel: 'BunnliTales', group: 'bengali' },
  { id: 'dqkgkPUBfEc', title: 'Fruit Friends song', channel: 'Totomoni Rhymes', group: 'bengali' },

  { id: 'AwW8s_r4g4w', title: 'Alhamdulillah, Bismillah, InshaAllah', channel: 'Omar & Hana', group: 'islamic' },
  { id: 'mQwgJ2-9lVI', title: 'Omar & Hana episodes', channel: 'Omar & Hana', group: 'islamic' },
  { id: 'QEDs5I9vg6I', title: 'Songs with Zaky', channel: 'One4kids', group: 'islamic' },
  { id: 'lWPY_IyZG50', title: 'Bismillah song', channel: 'MiniMuslims', group: 'islamic' }
];
const GROUPS = ['general', 'bengali', 'islamic', 'added'];
const GROUP_KEY = { general: 'grpGeneral', bengali: 'grpBengali', islamic: 'grpIslamic', added: 'grpAdded' };

function thumbUrl(id) { return 'https://i.ytimg.com/vi/' + id + '/mqdefault.jpg'; }
function customVideos() { return S.custom.map(c => ({ id: c.id, title: c.title, channel: c.channel || '', group: 'added' })); }
function allVideos() { return SUGGESTED.filter(v => !S.hidden.includes(v.id)).concat(customVideos()); }
function videoInfo(id) {
  return SUGGESTED.find(v => v.id === id) || customVideos().find(v => v.id === id) || { id, title: 'Your video', channel: '', group: 'added' };
}

/* tabs by group + a grid of cards; used by the setup step and by the picker the child sees */
function renderVideoPicker(box, opts) {
  const vids = allVideos();
  const groups = GROUPS.filter(g => vids.some(v => v.group === g));
  const sel = vids.find(v => v.id === opts.selected);
  let cur = groups.includes(opts.group) ? opts.group : (sel ? sel.group : groups[0]);
  box.innerHTML = '';
  const tabs = document.createElement('div'); tabs.className = 'vtabs';
  const grid = document.createElement('div'); grid.className = 'vgrid';
  box.append(tabs, grid);
  let selected = opts.selected;
  function draw() {
    tabs.innerHTML = ''; grid.innerHTML = '';
    groups.forEach(g => {
      const b = document.createElement('button'); b.className = 'vtab' + (g === cur ? ' active' : '');
      b.textContent = t(GROUP_KEY[g]); b.onclick = () => { cur = g; draw(); };
      tabs.appendChild(b);
    });
    vids.filter(v => v.group === cur).forEach(v => {
      const b = document.createElement('button'); b.className = 'sv' + (v.id === selected ? ' sel' : '');
      const img = document.createElement('img'); img.src = thumbUrl(v.id); img.alt = ''; img.loading = 'lazy';
      const s = document.createElement('span'); s.textContent = v.title;
      const c = document.createElement('small'); c.textContent = v.channel; s.appendChild(c);
      b.append(img, s);
      b.onclick = () => { selected = v.id; opts.onPick(v.id); if (opts.keepSelection !== false) draw(); };
      grid.appendChild(b);
    });
  }
  draw();
}
