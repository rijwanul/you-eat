# You Eat

A YouTube player that nags you to eat. The front camera checks, on your device, whether you are looking at the screen. After about 90 seconds of continuous looking, the video pauses and mutes and an overlay tells you to eat. It clears once you look away for a few seconds.

## First-run setup
After the parental code, a short guided setup runs: allow the camera, place the phone the way it will be during the meal (a preview checks that the whole face is in view, the distance and the light), calibrate with a moving pointer (about 6 seconds, centre first, then the four corners of the imaginary video area), choose a video, and start. Later meals run a shorter version. Calibration is saved separately for portrait and landscape, and only a parent (with the code) can recalibrate.

## Parental code and settings
On first launch a parent sets a 4-digit code. The code locks Settings, stopping the camera and the resume button on the eat screen. Settings hold the theme (Default, Light or Dark), videos, eating guard timings, camera and calibration tools, and the chew timer. The code is stored as a salted hash on the device only and cannot be recovered.

## Run
Host `index.html` over HTTPS (GitHub Pages or Cloudflare Pages), because the camera needs a secure origin. Open it on your phone, tap "Start eating guard" and allow the camera.

## Face gate
The video only plays while the camera is on and your whole face is inside the frame. If your face is cut off or leaves the frame for more than about a second, the video pauses and a screen asks you to show your face. It resumes by itself once your face is back. A short grace period (5 seconds by default, adjustable in settings) lets you turn away for a bite without the video pausing.

## Calibration
Tap Calibrate and look at the screen the way you normally watch for 3 seconds. Looking away is then measured against that pose, so a phone held below the camera does not count as looking down at your plate. It is saved on the device.

## Training mode
Settings, Training walks the child through six labeled actions (look at the screen, at the plate, to the side, chew, talk, sit still). The recorded values fit this child's own look thresholds and chew sensitivity, and a score shows how well they separate the actions. It runs on the device only; the result is saved only if the parent presses Save.

## Chew timer
While the guard is on, the same camera tracks jaw movement. The chin-to-nose distance (plus jaw opening) is watched for a steady chewing rhythm, which works with a closed mouth too, and the page shows the current streak, total chewing time, chew count and chews per minute, plus a live jaw graph. Prop the phone so your mouth is visible. Talking and yawning can occasionally look like chewing. Adjust "Chew sensitivity" in settings.

## Notes
- Search and trending need a YouTube Data API key (settings). Pasted video links work without one.
- Face tracking uses MediaPipe in the browser. Video never leaves the device.
- Settings: look limit, resume delay, looking-down sensitivity.
