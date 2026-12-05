<div align="center">

# YouEat

**A kids' video player that asks your child to eat when they stare at the screen too long.**

![License: ISC](https://img.shields.io/badge/license-ISC-orange)
![Runs on device](https://img.shields.io/badge/camera-on--device%20only-brightgreen)
![No build step](https://img.shields.io/badge/build-none-blue)
[![Live](https://img.shields.io/badge/live-rijwanul.github.io%2Fyou--eat-ff6b35)](https://rijwanul.github.io/you-eat/)
[![Views](https://hits.sh/github.com/rijwanul/you-eat.svg?label=views&color=ff6b35)](https://hits.sh/github.com/rijwanul/you-eat/)

</div>

Assalamualaikum, and welcome.

## Our goal

Many children will only eat while a video plays, and then forget to chew while they stare at the screen. YouEat keeps the video as a friendly helper instead of a distraction. While the child eats and looks around, the video plays. When the child stares at it for too long, the video pauses and mutes, and a screen asks them to look at their plate and eat.

## About

YouEat is a small web app. It embeds a YouTube video and uses the phone's front camera to see whether the child is looking at the screen. There is no account, no server of ours and no recording. The face tracking runs inside the browser on the phone, and nothing about the child leaves the device.

## What makes it different

- **No extension, no install needed.** It is a web page. Open it, add it to the home screen, and it works like an app.
- **The camera stays on the device.** Face tracking is done locally by MediaPipe. No picture is saved or sent.
- **It learns your child.** A short calibration and a training mode fit the thresholds to how this child sits, looks and chews.
- **A chew timer.** Jaw movement is tracked to show chewing streaks, total chewing time and chews per minute.
- **The video only plays while the whole face is in view.** A short grace period lets the child turn away for a bite.
- **A curated, safe video list.** 12 suggested videos (4 Islamic, 4 Bengali, 4 others). When a video ends, the app returns to its own picker, so YouTube's suggested videos never show.
- **Parent controls.** A 4-digit parental code locks the settings, stopping the camera and the resume button.
- **Light, Dark or follow the phone.** In landscape the video fills the screen and the controls float over it.
- **Rotation aware.** Turning the phone to an orientation that is not calibrated pauses the video and runs a quick calibration, with checks so a child cannot make the guard lenient. A parent can skip the checks with the code.

## Screenshots

<p align="center">
  <img src="docs/screenshots/01-welcome.png" width="200" alt="Welcome and parental code">
  <img src="docs/screenshots/02-calibrate.png" width="200" alt="Calibration">
  <img src="docs/screenshots/03-choose-video.png" width="200" alt="Choose a video">
  <img src="docs/screenshots/04-eat-screen.png" width="200" alt="Eat screen">
</p>
<p align="center">
  <img src="docs/screenshots/05-settings.png" width="200" alt="Settings">
  <img src="docs/screenshots/06-training.png" width="200" alt="Training result">
  <img src="docs/screenshots/07-landscape.png" width="420" alt="Landscape">
</p>

## How it works

1. **First launch.** A parent sets a 4-digit code and allows the camera.
2. **Place the phone** the way it will be during the meal. A preview checks the whole face, the distance and the light.
3. **Calibrate** in about 6 seconds by following a moving pointer around the imaginary video area.
4. **Choose a video** from the list and start.
5. **Watching.** The face tracker reads head turn, head tilt and eye direction. If the child keeps looking at the screen for the limit (90 seconds by default), the video pauses and the eat screen appears. It clears when the child looks away for a few seconds.
6. **Chewing.** The distance from nose to chin, plus how far the jaw is open, is watched for a steady rhythm of about one to three movements per second. That counts as chewing.
7. **Training mode** (Settings, Training) asks the child to look at the screen, at the plate, to the side, chew, talk and sit still. It fits personal thresholds and shows a score.

## Privacy and safety

- The camera picture is processed on the phone and is never stored or uploaded.
- Settings, calibration, the video list and the parental code are stored in the browser on that phone only. The code is stored as a salted hash.
- The only outside connections are to YouTube, to play the video (and for search, if a parent adds their own YouTube API key).
- The "views" badge at the top of this README is an image from the third-party service hits.sh. It exists only on this README page; the app itself never contacts it.
- The parental code is a convenience lock for a child, not strong security. Clearing the site data resets it.
- A YouTube API key placed in a web page is visible to anyone, so YouEat does not ship one. A parent can add their own key in Settings, Videos, and a short guide there explains how to get one. It stays on that device.
- Not a medical or safety device. Always stay near a young child who is eating.

### Known limits

- Detection has been tested with simulated data and a headless browser, not yet with many real children. Real-life accuracy will vary with light, camera angle and glasses.
- A hand covering the face can still fool the tracker.
- Some suggested Islamic videos contain light background music. Parents can hide any video in Settings.

## Tech stack

- Plain HTML, CSS and JavaScript, no build step
- [MediaPipe Face Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker) (self-hosted model and WebAssembly files)
- YouTube IFrame Player API, and optionally the YouTube Data API v3
- [Lucide](https://lucide.dev) icons (self-hosted)
- Installable web app (manifest and service worker)

```
you-eat/
  index.html            screens and layout
  manifest.webmanifest  home screen install
  sw.js                 offline cache
  css/app.css           themes and layout
  js/
    strings.js          all text in one place (for future translations)
    store.js            settings, theme, parental code hash
    pin.js              code pad and lockout
    detector.js         chew detector
    settings-ui.js      parent settings and video library
    videos.js           suggested videos and picker
    setup.js            guided setup and calibration
    training.js         training mode
    app.js              camera loop, face gate, YouTube player, eat screen
  vendor/               MediaPipe and Lucide files
  models/               face landmark model
  icons/  docs/
```

## Setup

### Host it (GitHub Pages or Cloudflare Pages)

The camera needs HTTPS, so host the files on a secure address.

- **GitHub Pages:** fork or clone the repo, then Settings, Pages, deploy from the `main` branch, root folder.
- **Cloudflare Pages:** connect the repo, leave the build command empty, and set the output folder to `/`.

Open the address on a phone, allow the camera, and use "Add to Home Screen".

### Run locally

```
git clone https://github.com/rijwanul/you-eat.git
cd you-eat
python3 -m http.server 8765
```

Open `http://localhost:8765`. The browser treats `localhost` as secure, so the camera works.

## Contributing

There are three easy ways to help:

1. **Test it** with a child at a real meal and report what worked and what did not (light, angle, glasses, age).
2. **Suggest videos** that are safe, kind and embeddable, especially in more languages.
3. **Translate.** All text lives in `js/strings.js`. Bengali is the next language planned.

Code changes are welcome too. Open an issue first for larger ideas.

## Contact

Rijwanul Hoque, contact@rijwanul.com

## Credits

- [MediaPipe](https://ai.google.dev/edge/mediapipe) by Google, for on-device face tracking
- [Lucide](https://lucide.dev) for the icons
- [YouTube](https://www.youtube.com) for the player. Videos belong to their creators.

## License

ISC License. See [LICENSE](LICENSE). Third-party files in `vendor/` and `models/` keep their own licenses.
