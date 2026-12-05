# You Eat

A YouTube player that nags you to eat. The front camera checks, on your device, whether you are looking at the screen. After about 90 seconds of continuous looking, the video pauses and mutes and an overlay tells you to eat. It clears once you look away for a few seconds.

## Run
Host `index.html` over HTTPS (GitHub Pages or Cloudflare Pages), because the camera needs a secure origin. Open it on your phone, tap "Start eating guard" and allow the camera.

## Notes
- Search and trending need a YouTube Data API key (settings). Pasted video links work without one.
- Face tracking uses MediaPipe in the browser. Video never leaves the device.
- Settings: look limit, resume delay, looking-down sensitivity.
