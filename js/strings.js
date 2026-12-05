/* All user-facing text lives here, so another language can be added later.
   Static HTML uses data-i18n / data-i18n-aria / data-i18n-ph attributes; scripts use t('key', {n: 3}). */
const STR = {
  appName: 'You Eat',
  settingsAria: 'Parent settings',
  closeAria: 'Close',

  welcomeTitle: 'Assalamualaikum',
  welcomeText: 'Welcome to You Eat. First, set a parental code. It locks the settings so only a parent can change them.',
  welcomeBtn: 'Set parental code',

  pinSetTitle: 'Set a parental code',
  pinSetSub: 'Choose 4 digits',
  pinConfirmTitle: 'Confirm the code',
  pinConfirmSub: 'Enter the same 4 digits again',
  pinMismatch: 'The codes did not match. Try again.',
  pinEnterTitle: 'Parental code',
  pinEnterSub: 'Enter the code to continue',
  pinWrong: 'Wrong code. Try again.',
  pinLockedTitle: 'Too many tries',
  pinLockedSub: 'Try again in {n} seconds',
  pinNewTitle: 'New parental code',
  pinSaved: 'Parental code saved',
  cancel: 'Cancel',

  start: 'Start',
  stop: 'Stop',
  guardOff: 'Camera is off',
  loadingModel: 'Loading face model...',
  startFailed: 'Could not start: {msg}. The camera needs HTTPS and permission.',
  needStartFirst: 'Start the camera first, then calibrate.',
  waitingVideo: 'Waiting for the video to play',
  faceFoundSoon: 'Face found, starting soon',
  showFaceToPlay: 'Show your whole face to play',
  lookingAway: 'Looking away. Good.',
  watchingFor: 'Watching for {s}s of {max}s',
  eatTime: 'Eat time.',
  lookAwayMore: 'Look away {n}s more to resume',
  calibrating: 'Calibrating.',
  calibratingHelp: 'Look at the screen the way you normally watch... {n}s',
  calibrated: 'Calibrated.',
  calibrationFailed: 'Calibration failed: keep your whole face in view and try again.',

  gateNeedCamTitle: 'Camera needed',
  gateNeedCamText: 'Start the camera so the video can play. Your whole face must be visible in the frame.',
  gateStartingTitle: 'Starting camera...',
  gateStartingText: 'Loading the face model and opening the camera. Allow camera access if asked.',
  gateShowFaceTitle: 'Show your whole face',
  gateShowFaceText: 'Move your phone so your full face fits in the preview. The video plays when it does.',
  gateStartBtn: 'Start camera',
  gateStopBtn: 'Stop camera',

  eatTitle: 'Eat your food!',
  eatText: 'You have been staring at the screen for a while. Look at your plate and enjoy your meal. The video resumes when you look away for a few seconds.',
  resumeNow: 'Resume now (parent)',

  settingsTitle: 'Settings',
  tabGeneral: 'General',
  tabVideos: 'Videos',
  tabGuard: 'Eating guard',
  tabCamera: 'Camera',
  tabChew: 'Chew timer',

  themeTitle: 'Theme',
  themeDefault: 'Default',
  themeLight: 'Light',
  themeDark: 'Dark',
  themeHelp: 'Default follows your phone\'s light or dark setting.',
  parentCode: 'Parental code',
  changeCode: 'Change parental code',
  codeHelp: 'The code locks the settings, stopping the camera and the resume button. It is stored on this device only, and it cannot be recovered. If it is forgotten, clear the site data for this page to start over.',

  videosPlayLink: 'Play a video link',
  linkPh: 'Paste a YouTube link',
  play: 'Play',
  apiTitle: 'YouTube search (optional)',
  apiKey: 'Your YouTube Data API key',
  apiHelp: 'Search and trending appear once you add your own key. It stays on this device.',
  searchPh: 'Search YouTube',
  searching: 'Searching...',
  loadingTrending: 'Loading trending...',
  trending: 'Trending',
  resultsFor: 'Results for "{q}"',
  needKeyTrending: 'Add a YouTube API key above to see search and trending. You can still paste a video link.',
  needKeySearch: 'Search needs an API key. Paste a video link instead.',
  searchFailed: 'Search failed: {msg}',
  trendingFailed: 'Could not load trending: {msg}',

  guardLimit: 'Look limit before the eat screen (seconds)',
  guardResume: 'Look away this long to resume (seconds)',
  guardGrace: 'Face out-of-frame grace before the video pauses (seconds)',
  guardGraceHelp: 'Lets your child turn away for a bite without the video pausing.',

  camPreviewTitle: 'Camera preview',
  camOff: 'The camera is off. Press Start on the main screen.',
  sens: 'Looking-down sensitivity',
  sensHelp: 'Used until you calibrate. Higher means more forgiving.',
  calibrate: 'Calibrate',
  recalibrate: 'Recalibrate',
  clearCal: 'Clear calibration',
  calCleared: 'Calibration cleared',
  calHelp: 'Look at the screen the way your child normally watches for 3 seconds. Looking away is then measured against that pose.',
  testTitle: 'Testing',
  testOverlay: 'Test the eat screen',
  liveValues: 'Live values',

  chewSens: 'Chew sensitivity: smallest jaw movement counted',
  chewSensHelp: 'Lower means more sensitive.',
  chewStartHint: 'Chew timer: start the camera to track chewing',
  chewing: 'Chewing',
  notChewing: 'Not chewing',
  reset: 'Reset',
  thisStreak: 'this streak',
  totalChewing: 'total chewing',
  chews: 'chews',
  chewsPerMin: 'chews/min'
};

function t(key, vars) {
  let s = STR[key];
  if (s === undefined) return key;
  if (vars) for (const k in vars) s = s.replace('{' + k + '}', vars[k]);
  return s;
}

function applyStrings(root) {
  root = root || document;
  root.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll('[data-i18n-ph]').forEach(el => { el.placeholder = t(el.dataset.i18nPh); });
  root.querySelectorAll('[data-i18n-aria]').forEach(el => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
}
