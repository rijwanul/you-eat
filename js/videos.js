/* Suggested videos. Phase 3 fills this with the full kid-friendly list in three groups. */
const SUGGESTED = [
  { id: 'F4hB1CemnmI', title: 'Sample video', group: 'general' }
];
function thumbUrl(id) { return 'https://i.ytimg.com/vi/' + id + '/mqdefault.jpg'; }
function videoInfo(id) { return SUGGESTED.find(v => v.id === id) || { id, title: 'Your video', group: 'custom' }; }
