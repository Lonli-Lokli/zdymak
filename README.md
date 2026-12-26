# zdymak

[![npm version](https://img.shields.io/npm/v/zdymak?logo=npm&color=cb3837)](https://www.npmjs.com/package/zdymak)
[![npm downloads](https://img.shields.io/npm/dm/zdymak?logo=npm&color=cb3837)](https://www.npmjs.com/package/zdymak)
[![node](https://img.shields.io/node/v/zdymak?logo=nodedotjs&color=5FA04E)](https://nodejs.org)
[![license](https://img.shields.io/npm/l/zdymak?color=blue)](LICENSE)
[![companion: vydanne](https://img.shields.io/badge/companion-vydanne-6e40c9?logo=github)](https://github.com/Lonli-Lokli/vydanne)

**Premium App Store & Google Play preview videos — from your screenshots, in one command.**

Turn a handful of app screenshots into a cinematic, **spec-compliant** store preview: spring-eased camera
moves, kinetic captions, and an encode that App Store Connect and Google Play accept without a fight. One
small config per project; the engine lives here, shared across all your apps.

<p align="center">
  <video src="https://github.com/Lonli-Lokli/zdymak/raw/main/docs/demo.mp4" width="300" controls muted loop playsinline></video>
  <img src="docs/demo.gif" alt="zdymak demo — flat screenshots composed into a device-framed store preview" width="300">
</p>
<p align="center"><em>▶︎ Made by zdymak, from six real app screenshots. <code>npm run demo</code> rebuilds it
(<code>examples/promo.config.mjs</code>) — the same scene list also renders an iPhone reel and a Play promo.</em></p>

> Why it exists: a plain "Ken-Burns zoom over screenshots" reads as amateur, and hand-encoding to each
> store's exact spec (Apple: 886×1920, H.264 High@4.0, 15–30s, **no device frame**) is fiddly and easy to
> get rejected. This bakes the premium motion and the store rules in.

<br>

## What you get

| | |
|---|---|
| 🎬 **Premium motion** | Per-scene **spring dolly** (push-in / pull-back / drift) that eases and *settles* — not a flat pan. Captions sit **outside** the camera so they stay steady while the screen drifts (parallax), and rise in with a spring. |
| ✅ **Store-compliant** | Full-bleed (no bezel — Apple rejects bezels), exact resolution, H.264 High @ the right level, yuv420p, faststart. |
| 🍎 **App Store + 🤖 Play** | One 886×1920 file fills both iPhone App Preview slots; a 1080×1920 file is ready for a Play/YouTube promo. |
| 📸 **It can take the screenshots too** | Not just a compositor: it **drives your app** and captures every screen — boots an iOS sim (and can build+install), walks Android over `adb` with a clean status bar, or navigates a web app with Playwright. |
| ⚙️ **Config-driven** | Everything project-specific is one `zdymak.config.mjs`. The tool is otherwise generic. |

<br>

## Install

```sh
npm i -g zdymak      # global CLI → `zdymak <command>`
# …or per-project:
npm i -D zdymak      # → `npx zdymak <command>`
```

Also needs **Node ≥18** and **ffmpeg** on your `PATH`:

| Platform | Install ffmpeg |
|---|---|
| **macOS** | `brew install ffmpeg` |
| **Linux** — Debian/Ubuntu | `sudo apt install ffmpeg` |
| **Linux** — Fedora | `sudo dnf install ffmpeg` |
| **Windows** | `winget install Gyan.FFmpeg`  ·  or `choco install ffmpeg` / `scoop install ffmpeg` |

zdymak finds ffmpeg on `PATH`, or set `$FFMPEG` to an explicit binary. Video generation is pure Node +
ffmpeg — no platform SDKs. Screenshot **capture** additionally needs that platform's toolchain: **Xcode**
for `--platform ios`, the **Android SDK / `adb`** for `--platform android`.

<br>

## The other half of a release — [vydanne](https://github.com/Lonli-Lokli/vydanne)

zdymak makes the **media**. Its sibling **[vydanne](https://github.com/Lonli-Lokli/vydanne)** does
everything else a store submission needs, so you never touch App Store Connect's web forms:

| | **zdymak** 📸 | [vydanne](https://github.com/Lonli-Lokli/vydanne) 📝 |
|---|---|---|
| Makes | Screenshots, App Preview videos, Play feature graphic | Listing text in every language, age rating, review contact, privacy & accessibility labels, IAP text, export-compliance PDF |
| Ends with | Image + video files on disk | Those files **uploaded**, the listing filled in and verified |

They're built to line up: zdymak's default output paths (`marketing/out/play-feature-graphic.png`,
`play-phone-plain/`, `play-tablet-plain/`, …) are exactly the paths vydanne uploads from — no glue.

```sh
npm run store-assets                 # zdymak: build the media
npx vydanne preflight && npx vydanne fill   # vydanne: check, then push the listing
```

Neither tool ever submits your app for review. vydanne's `prepare` does attach the uploaded build to
the draft version; Add to Review and Submit stay yours, in the web UI.

<br>

## Quickstart

**1. Add a config** to your project root (copy `examples/example.config.mjs` → `zdymak.config.mjs`):

```js
export default {
  brand: { ink: '#0b0b0a', title: '#F5F5F4', sub: '#9ae6b4' },
  screenshotsDir: './screenshots',       // where your PNGs live
  suffix: '',                             // scene id "welcome" → screenshots/welcome.png
  scenes: [
    { id: 'welcome',  title: 'Your hook.',        sub: 'The promise, briefly.', move: 'pushInSlow' },
    { id: 'feature-1', title: 'What it does.',     sub: 'Why it matters.',       move: 'driftUp' },
    { id: 'offer',    title: 'The honest offer.',  sub: 'Price / trial, plainly.', move: 'pullBackSlow' },
  ],
  targets: ['appstore-preview', 'play-promo'],
  out: './store-assets',
};
```

**2. Build:**

```sh
zdymak video
# → store-assets/appstore-preview.mp4   (886×1920, upload to App Store Connect)
# → store-assets/play-promo.mp4         (1080×1920, upload to YouTube, link in Play Console)
```

That's it. `zdymak specs` prints every target and its exact dimensions.

<br>

## Getting the screenshots — bring your own, or let zdymak drive the app

<p align="center">
  <img src="docs/capture-modes.png" alt="Two ways to get screenshots: bring your own PNGs, or let zdymak drive your app on iOS, Android and web" width="820">
</p>

**Mode A — bring your own.** Point `screenshotsDir` at any folder of PNGs: Xcode, an XCUITest capture,
Android Studio, Figma, anywhere.

**Mode B — zdymak drives your app and captures it.** This is the part people miss: it isn't only a
compositor. Give it a way to reach each screen and it will boot the device, walk the app through every
screen in order, and write a store-ready PNG per screen (alpha stripped — stores reject transparency).

```sh
# iOS — optionally BUILDS first, then boots a simulator (+ installs), then relaunches the app once per screen
zdymak capture --platform ios --bundle com.x.app --arg -marketingScreen   --states welcome,today,study,answer --suffix -light   --build --project App.xcodeproj --scheme App --out ./screenshots

# Android — same idea over adb, driving an intent extra
zdymak capture --platform android --component com.x.app/.MainActivity --arg marketingScreen   --states welcome,today,study,answer --out ./screenshots

# Web — no handle needed at all; the URL IS the handle
zdymak capture --platform web --url http://localhost:3000 --states /,/today,/study --out ./screenshots
```

| Platform | How it drives | What your app must provide | Needs |
|---|---|---|---|
| **iOS** | Boots/creates a simulator, optionally `xcodebuild`s and installs, then relaunches with `<arg> <state>` per screen and screenshots via `simctl`. Pins the status bar to 9:41, full bars, charging. | A launch-arg "handle" that routes to a seeded screen (e.g. reads `-marketingScreen <id>`) | Xcode |
| **Android** | `am start -n <component> --es <arg> <state>` per screen, then `adb exec-out screencap`. Turns on **SystemUI demo mode** first, so the status bar is clean (9:41, full battery/signal, no notifications, nothing badged "!") and restores it after. | An intent extra that routes to a seeded screen | Android SDK / `adb` |
| **Web** | Playwright navigates each path itself, disables animations, waits for `document.fonts.ready` and undecoded images. Device descriptors, dark mode, locale, full-page. | Nothing — just a URL | `npm i -D playwright` |

There's also a single-shot mode (`--name welcome`) that snaps whatever is currently on screen, and
`--record` for a screen recording you can feed to the live-footage `reel`.

**iOS never photographs a launch screen.** After `--settle` (seconds, default `4`) an iOS still is compared
with the screen as it was 0.4 s after the launch; while less than 4% of it has changed, in colour and in detail
(a dark card over a dimmed scene can stay within a launch screen's dark ground in colour), the app has not
drawn the state yet; on a turned screen, whose launch frame is shot before the turn, the middle square of each
is compared, and two frames that are neither one size nor one size turned stop the run, and zdymak waits up to `--ready-wait` more seconds (default `30`), lets the screen come
to rest and shoots then. The first launch after an install compiles the app's shaders, and on a loaded
machine that outlasted an 18 s settle: the shot went to the store as a picture of the launch screen, which
is not blank, so nothing else caught it.

A scene that draws in under 0.4 s is already on that first frame, so an unchanged screen alone does not mean
a launch screen. The run learns what its launch screen looks like from the states that left it: a first frame
that looks like none of those is the scene drawn at once, shot without the wait and measured against the
launch screen instead. A state that never changed is judged when every state is shot, so the order of the
states does not matter: the capture fails naming it when its first frame looks like a launch screen the run
saw give way, or when the run saw none. Android stills are checked the same way.

### Composing the shot: `tilt`, `deviceScale`, `deviceY`

Both stores constrain screenshot **pixels**, not **layout**. Apple's specification covers size, file
type and the no-alpha rule and says nothing about device frames, text overlays or composition; Play
caps count and aspect ratio. So layout is the axis with the most room in it, and the cheapest way to
stop two listings built from one house style looking like one product.

```js
theme: {
  tilt: -6,          // degrees, about the device's own centre
  deviceScale: 1.18, // >1 lets the body run off the frame edge
  deviceY: 0.62,     // device centre as a fraction of height
}
```

All three default to the previous centred-upright device, so an existing config renders unchanged
until it opts in. They compose: `deviceScale` above 1 with a lowered `deviceY` is the "phone running
off the bottom edge" layout, and adding `tilt` gives the angled-hero look.

One Play-specific rule worth knowing: the **feature graphic must not contain a device frame** at all.
That is a content rule on that asset alone, and it is easy to violate by inheriting a screenshot
theme into `play-feature-graphic`.

### `--language` — capture the app in the locale you're shipping to

`screenshots --locale` translates the **caption**. It cannot touch the picture underneath, so a fully
localized app still ships every locale's set showing its *source-language* UI with a translated
headline over it — a picture of an app that shopper will not get. `--language` captures the screen
itself in that language:

```sh
zdymak capture --platform ios --bundle com.x.app --arg -screen --states a,b,c   --language ja --out ./screenshots-ja
```

- **iOS** passes `-AppleLanguages (ja) -AppleLocale ja_JP` as **launch arguments**, so no device
  state is mutated and there is nothing to put back. `AppleLanguages` needs an array literal, which
  is why the value is parenthesised — a bare tag is silently ignored and you get the base language
  back with a green tick. `--applelocale` overrides the formatting locale, which otherwise defaults
  to the tag with `-` rewritten as `_`.
- **Android** uses `cmd locale set-app-locales` (the per-app override, **API 33+**), force-stops so
  the first state is already translated, and clears the override afterwards. Unlike the iOS route
  this *is* device state: if a run dies between the two, the emulator is left in that language.

**Then point the renderer at those captures** with a `{locale}` token in `capturesDir`:

```js
devices: {
  iphone: {
    capturesDir: './captures/{locale}',            // ← resolved per render locale
    screenshots: [{ target: 'appstore-iphone-6.9', style: 'premium' }],
  },
},
sourceLocale: 'en',   // what {locale} means on the base pass, which has no locale. Default 'en'.
```

`zdymak screenshots --locale ja` then frames `./captures/ja/*.png` under the Japanese captions, so the
picture and the headline finally agree. A `capturesDir` with no token ignores the locale entirely,
which is what every existing config does, so nothing changes until you opt in.

The token is resolved per render rather than at config load, because a scene binds its image path to
its captures dir. A device whose per-locale directory is missing reports `NO <locale> CAPTURES` with
the path it looked for, rather than the generic "skipped" that reads like a device you do not ship.

### `--orientation` — photograph a tablet both ways (iOS)

Both stores accept either orientation **in a single slot** and will show them together, so an app
whose tablet layout genuinely changes on rotation can prove it. Capture each orientation into its own
directory and give each its own device entry:

```sh
zdymak capture --platform ios --bundle com.x.app --arg -screen --states a,b,c   --device 'iPad Pro 13-inch (M5)' --orientation landscape-left --out ./shots/ipad-landscape
```

`portrait` (default) · `landscape-left` · `landscape-right` · `portrait-upside-down`.

Pair it with the rotated targets — `appstore-ipad-13-landscape` (2752×2064) and
`play-tablet-portrait` (1600×2560). Neither needs a new device drawing: the frames derive their body
from the capture's own aspect, so a landscape screen already yields a landscape iPad.

Two things worth knowing, because both fail by producing a perfectly valid PNG:

- **`simctl` cannot rotate**, and its screenshots ignore rotation. On Xcode 27 zdymak turns the device
  with `xcrun devicectl device orientation set --device <udid>`, aimed at that simulator alone. On Xcode
  26 and before orientation lives in the Simulator *app*, so it drives its Device ▸ Orientation menu,
  which needs the terminal to have **System Settings ▸ Privacy & Security ▸ Accessibility**; that menu
  acts on the window in front, so zdymak first raises the window titled with the device's name, which
  matters when another simulator is booted beside it. The framebuffer then comes back portrait-shaped
  with the interface lying on its side; zdymak stands it back up.
- **iOS refuses an orientation the app does not declare**, and on iPad the key it reads is
  `UISupportedInterfaceOrientations~ipad`, not the plain one. Since every failure here leaves the
  device where it was — and would hand you a full set of good *portrait* screenshots filed as
  landscape — the turn is verified, and a device that did not move is an error, not a warning.
  A turn asked for while a simulator is still finishing its boot can be dropped, so an unmoved device
  is asked once more, from portrait, before the error; the error names any other simulator that was
  booted at the time.

A simulator that was already running, already turned, is fine: the turn starts from portrait, and the
capture puts it back to portrait at the end, `--keep` or not.

On **Android** there is no flag, because `--size` already does it better: relayouting to `1600x2560`
gives the app a real upright tablet (800×1280dp at density 320), while rotating a 16:9 landscape
figure would hand it 405×720dp — a large phone, which is the layout the set exists to disprove.

### `--posture` — every way an iPhone Duo is held (iOS)

A folding phone is six layouts, not one screen held two ways, and its store slot takes all of them.
`--posture` folds and turns the iPhone Duo simulator (Xcode 27.1 or later) and photographs the screen
that is on:

```sh
zdymak capture --platform ios --device 'iPhone Duo' --bundle com.x.app --arg -screen --states home,table \
  --posture half-book --out ./shots/duo-half-book
```

| `--posture` | Hinge | Held | Screen on | Capture | Target |
|---|---|---|---|---|---|
| `closed` | 0° | upright | outer | 1398×2034 | `appstore-iphone-duo-outer` |
| `closed-turned` · `closed-turned-right` | 0° | on its side | outer | 2034×1398 | `appstore-iphone-duo-outer-landscape` |
| `open` | 180° | upright, open like a book | inner | 2853×2007 | `appstore-iphone-duo-inner-landscape` |
| `open-upright` | 180° | on its side | inner | 2007×2853 | `appstore-iphone-duo-inner` |
| `half-book` | 110° | like a book, fold upright | inner | 2853×2007 | `appstore-iphone-duo-inner-landscape` |
| `half-laptop` | 110° | like a laptop, fold across | inner | 2007×2853 | `appstore-iphone-duo-inner` |

`--hinge <deg>` changes a half-open angle (35–130). simctl has no hinge command and `devicectl device
orientation set` reports success and changes nothing, so this posts the events Xcode's Device Hub sends,
from inside the simulator, with the helper vendored from [duoctl](https://github.com/skarol/duoctl) (MIT;
compiled on first use and cached under `~/Library/Caches/zdymak`). What it does, and why, measured on
iOS 27.1:

- **A half-open posture is reached by opening flat and folding back**, as a hand does. Opening, the inner
  screen comes on between 120° and 135°; closing, it stays on down to about 30°. Straight from closed to
  110° would leave the outer screen on.
- **It photographs the screen that is on** (`simctl io screenshot --display`, the active display read
  from devicectl). Without `--display` simctl takes the outer screen even while it is off — a black
  image — and with the display of a screen that is off it waits forever, so the shot has a timeout.
  Every screenshot of a posture names its display, the probe that waits for a screen to settle included:
  on a phone with two displays simctl refuses to pick one.
- **It waits for the screen in reads, not seconds**: three reads in a row of the wanted display, a second
  apart, out of 60 just after the boot, 20 after a fold and 10 before a shot. A devicectl read can itself
  take many seconds on a simulator just booted, and a clock budget failed postures that had taken. When the
  wanted screen has not come on, it waits once more (a simulator can show a fold twenty reads late), then folds
  the phone once more from closed before it refuses.
- **The shot must have the posture's shape.** An iPhone app turns only when its Info.plist lists the
  landscape orientations *and* it allows them on a phone that folds; one that does not stays upright,
  and that is an error rather than a portrait set filed as landscape.
- **iOS draws its own status** — the 9:41 column or corner is in the capture — so frame these shots with
  `theme: { statusBar: false }`.
- **A half-open phone photographs flat.** The capture is the screen as its pixels are; the fold shows
  only in how the app splits its layout around it. To show the phone half open in the store shot, give
  the scene [`fold`](#fold-the-half-open-iphone-duo-in-3d): the frame then stands the Duo half open
  around that same capture.

**What iOS reserves in each posture** (window points, iOS 27.1 simulator), which is what an app has to
lay itself out around. iOS 27.1 reports them as `GeometryProxy.reservedRegions(kind: .occlusion)` and
`(kind: .division)` in SwiftUI and `UIView.reservedRegions(kind:)` in UIKit; the hinge comes through
`onHingeChange` (`DeviceHingeContext`).

| Posture | Window | Reserved |
|---|---|---|
| closed | 466×678 | a status column down the right edge: the block (382, 0, 84×170), camera at (399.7, 29.3, 37×37) |
| closed, turned left | 678×466 | the column on the left: block (0, 0, 84×82); insets left 84, top 17.33, bottom 34 |
| closed, turned right | 678×466 | the column on the right, its status block at the foot (594, 384, 84×82) |
| open | 951×669 | a corner block at the top right (867, 0, 84×120) |
| open upright | 669×951 | a strip across the top, its corner (535, 0, 134×82) |
| half open like a laptop | 669×951 | the fold as a division (0, 455.5, 669×40) |
| half open like a book | 951×669 | the fold as a division (455.5, 0, 40×669) |

**The set.** All four Duo targets share ONE store slot of ten. zdymak numbers each target's files on
its own (`01-….png`), so give the scenes ids without numbers and let vydanne's bridge
(`bridge.apple.iphoneduo.dirs`) merge the four folders in the order it lists them.

**Captions.** A posture's scene usually has an id of its own (`closed-fresh`, from
`screenshots-duo-closed/fresh.png`), and a caption is looked up by id, so such a scene renders with an
empty headline in every language. Give it `captionOf: 'fresh'` and it takes the top-level `fresh` scene's
`title` and `sub` and every locale's translation of them:

```js
const duo = (posture, states) => states.map((state) => ({
  id: `${posture}-${state}`, image: `./screenshots-duo-${posture}/${state}.png`, captionOf: state,
}));
```

### `--record --states` — live footage, one clip per screen

Add `--record` to the driven form and each state is recorded as a **clip** instead of snapped as a still.
Use it when the app animates *itself* — an autoplay demo, an auto-scroll, a reveal — so the store video
shows the real thing moving rather than a Ken Burns dolly over a screenshot.

```bash
zdymak capture --platform android --record \
  --component com.x.app/.MainActivity --arg state --states play \
  --size 1080x1920 --density 400 --hold 1.8 --out ./rec
# ▶︎ Display override 1080x1920 @ 400dpi
# ✓ play.mp4  (head trimmed 2.35s, held 1.8s)
```

Android does three things here that you would otherwise rediscover the hard way:

| Flag | Why it exists |
|---|---|
| `--size WxH` (+ `--density`) | Phones are **taller** than the video spec — a Pixel is 1080×2400, `play-promo` wants 1080×1920. This relayouts the app to the target aspect so the recording IS the spec, uncropped. Cropping the 2400-tall capture instead guillotines the bottom of the screen, which is where the primary buttons live. Reset automatically (`--keep` skips). |
| auto head-trim | A driven recording opens on the launcher plus the app's blank starting window. The head is found as the first sustained brightness step and cut. Heuristic — an app that paints *darker* than the launcher defeats it, so `--trim <s>` overrides. |
| `--hold` (default 1.5s) | `screenrecord` **stops emitting as soon as the screen goes static**, so a clip that ends on a settled screen gets cut off mid-beat. This clones the final frame back on — faithful, since the app genuinely sits there. |

The app must actually move during the window, so drive it with a state handle that autoplays. The clips
feed `zdymak reel`; a `--size`-matched clip is also directly shippable to the store slot.

Also note `--wifi`: below API 36 the Android status bar hides wifi by default, because `network wifi show`
populates both the legacy and modern wifi slot on API 34 emulators and renders **two** icons. The mobile bars
carry the "connected" read instead. On a real device the duplicate doesn't happen — pass `--wifi` there. From
API 36 wifi alone carries it: demo mode's mobile icon, entered over an app already in front, stays white on a
light status bar (it takes no tint from the app's light-bar flag), while wifi is drawn once and tinted. Signal
icons are always marked internet-validated, or SystemUI badges each one with a "!" that reads as a broken
phone in a store asset.

**It cleans up after itself.** Capture is setup *and* teardown: on iOS the status-bar override is cleared,
a simulator this run booted is shut down, and a throwaway device it created is deleted — all in a
`finally`, so a failed build can't strand a booted sim (~1.7 GB resident) with a faked status bar. A
simulator you already had running is left exactly as it was. On Android, SystemUI demo mode is switched
back off. Pass **`--keep`** to skip teardown when you want to poke at the device afterwards.

So a script that runs several captures on one device (every locale, both orientations) should boot that
device itself before the first, or under whatever keeps a device up between jobs: each capture then finds
it running and leaves it running, and the script shuts it down once at the end. `--keep` is for looking at
the device, not for chaining captures: a simulator a run booted and kept has nobody left to shut it down.

It does **not** build your app for Android or web — that's your toolchain; on iOS `--build` will do it.
And a note on macOS: there is deliberately no `--platform macos` capture, because reading a specific
native window's pixels needs a TCC grant (Screen Recording or Accessibility) and can't be a clean
one-command capture. Drive a Mac app from your own XCUITest and let zdymak compose the result.

**Web (Playwright).** A web app's "handle" is just its URL, so `--states` takes paths and the tool drives
itself:

```sh
zdymak capture --platform web --url http://localhost:3000   --states /,/today,/study --suffix -light --out ./screenshots

zdymak capture --platform web --url http://localhost:3000 --states /   --theme dark --device "iPhone 15 Pro" --suffix -mobile --out ./screenshots
```

| Flag | Meaning |
|---|---|
| `--url` | Base URL. A state may also be an absolute URL. |
| `--states` | Comma-separated paths. `/` → `home.png`, `/today` → `today.png`, `/today.html` → `today.png`. |
| `--viewport` / `--dsf` | Desktop size (default `1280x800`) and device scale factor (default `2`, retina-sharp). |
| `--device` | A Playwright device descriptor (`"iPhone 15 Pro"`, `"Pixel 7"`, `"iPad Pro 11"`) — brings its own viewport, DPR and UA. Overrides `--viewport`. |
| `--theme` | `light` (default) or `dark` → `prefers-color-scheme`. |
| `--locale` | e.g. `de-DE`, for localized capture sets. |
| `--wait` | CSS selector to wait for before shooting. |
| `--full-page` | Whole scrollable page instead of the viewport. |
| `--settle` | Extra seconds after load (default `1`). |

Playwright is an **optional dependency** — it downloads a browser, which nobody capturing only mobile
should pay for. Install it where you need it: `npm i -D playwright && npx playwright install chromium`.

Shots are made **reproducible**, so a re-run differs only where the UI did: CSS/SMIL animations and
transitions are forced to zero duration (`prefers-reduced-motion` is only a hint apps may ignore), the
caret is hidden, and each shot waits for `document.fonts.ready` plus any undecoded images — a webfont
swapping in one frame late is the classic cause of a mystery screenshot diff.

<br>

## Config reference

| Key | Meaning |
|---|---|
| `brand.ink` / `.title` / `.sub` | Hex colours for the caption scrim + title + subtitle. |
| `brand.fontPaths` | Optional custom TTFs (else: system font — San Francisco on macOS). |
| `brand.name` / `.tagline` / `.endline` / `.endsub` / `.logo` | **Reel target only** — wordmark, cold-open tagline, end-card lines, and the icon PNG for the device-framed `social-reel` bookends. |
| `brand.reel` | **Reel target only** — optional palette overrides (`bgTop`, `bgBottom`, `glowLight`, `matteTop`, `matteBottom`, `glowDark`, `titleColor`, `subColor`, `bookendTitle`, `bookendSub`). |
| `brand.fan` + `.fanSpread` / `.fanX` / `.fanY` / `.fanHeight` | **Feature graphic and the App Store creative graphics** — images fanned out like a hand of cards: each rotated a little further from the middle, overlapped and drop-shadowed. For a game whose graphic sells a deck rather than a screen. Missing files are skipped, not fatal. Defaults: 0.17 rad between neighbours, centred 55% across and 92% down, 300px tall. `fanX`/`fanY`/`fanHeight` are feature-graphic pixels; the header and search graphics place the fan themselves (only `fan` and `fanSpread` apply). |
| `brand.textOffsetY` | **Feature graphic only** — shifts the whole left-hand block (lockup, tagline, endline) down together, keeping its internal spacing. The default hangs it from the top, which strands a short tagline in the upper corner with the bottom third empty. |
| `brand.lockupGap` | Icon-to-wordmark gap as a fraction of the icon size, applied to the feature graphic **and** the reel's cold-open and end-card, so one value keeps the lockup consistent across both. Default 0.32 on the reel. |
| `screenshotsDir` + `suffix` | Resolve `scene.id` → `${screenshotsDir}/${id}${suffix}.png`. |
| `scenes[]` | `{ id \| image, title, sub, move }`. `image` overrides the id lookup. |
| `scenes[].move` | `pushIn` · `pushInSlow` · `pullBack` · `pullBackSlow` · `driftUp` · `driftDown` · `driftLeft` · `driftRight` · `still`. Omit to auto-vary. |
| `targets[]` | Which videos to build from the top-level scenes (`zdymak specs` lists them). |
| `sceneDur` / `xfade` | Seconds per scene / cross-dissolve. Tune total length to the store's 15–30s window. |
| `theme` | **Video** matte styling — the premium-technique block (see **Theme options** below). Brand-driven defaults. |
| `stillTheme` | **Screenshot** matte styling — same option shape as `theme`; falls back to `theme` when unset. |
| `timing` | Reel-mode timeline override `{ coldOpen, scene, endCard, xfade }` for the `social-reel` bookends. |
| `music` | Optional bed for **every** video: `{ path, offset, fadeIn, fadeOut, volume }` (silent if omitted). |
| `devices` | Per-device **screenshots + reels** (see below). Configure only the devices you ship. |
| `captions` | **Localized screenshot sets** — `{ locale: './captions/de.json' \| { sceneId: { title, sub } } }` (see below). |
| `reel` | **Live-footage reel** — composite driven video `clip`s / `images` on a clean light matte, cross-dissolves. One entry, or an **array** to cut the same footage several ways from one config (see **Live-footage reel** below). |
| `out` | Output directory. |

### Theme options (`theme` / `stillTheme`)

Both accept the same block; every key is optional with a brand-driven default. **Screenshots assume the
premium store-shot shape by default** — `captionAnchor: 'top'`, and `fit: 'contain'` for frameless windows —
so a typical `stillTheme` only sets colours. Override any key per shot.

| Key | Default | Meaning |
|---|---|---|
| `bgTop` / `bgBottom` | brand | Matte gradient top / bottom colour. |
| `glow` / `glowAlpha` | brand.sub / `0.16` | Soft radial brand-glow colour + strength. |
| `vignette` | `0.3` | 0..1 edge darkening (use `0` on a light matte). |
| `inset` | `0.955` | Fraction of the frame the screen fills (lower floats it with a wider matte border). |
| `label` | `true` | Show the caption on a pill; `false` = plain text, no pill. |
| `labelColor` / `subColor` | brand.title / brand.sub | Caption title + subtitle colour. |
| `handle` | — | Optional persistent top handle text (e.g. `@yourapp`). |
| `captionAnchor` | `bottom` (video) · `top` (stills) | Caption above (`top`) or below (`bottom`) the device. |
| `fit` | `cover` · `contain` (frameless stills) | `cover` fills + crops; `contain` shows the **whole** capture (e.g. a Mac window) with matte margins. |
| `headlineScale` | `0.062` | Caption headline size as a fraction of the frame's short edge — bump it for bigger, bolder headlines. |
| `statusBar` | `auto` | Paint a clean status bar (time · signal · wifi · **full** battery) into the empty status-bar band a capture may carry. `auto` draws it only when such a band is detected, `true` forces it, `false` skips. `column` draws the **closed iPhone Duo's status column** down the right edge instead (see [below](#the-closed-iphone-duo-a-status-column-not-a-bar)); opt in per shot, it is never the default. |
| `statusBarTime` | `9:41` | The clock shown in that status bar. |
| `statusBarCellular` | inferred | Draw cell-signal bars. On for phones, off for tablets (Wi-Fi models) and landscape captures — a Wi-Fi-only device showing signal bars is a detail that's simply false. Google asks for battery/WiFi/cell **full**, so phones show all three. |
| `anchor` | `center` | Cover-fit anchor when the capture is taller than the slot. `top` crops from the bottom only, keeping the status bar and the screen's own heading. |
| `frame` | `phone` (reel) | Device frame around a reel screen: `'phone'` iPhone bezel, or `false` for a bare rounded screen. |
| `bleed` | `false` | Reel only: the source **fills the whole frame** (no matte / frame / shadow) — a compliant full-bleed App Store App Preview. |

<br>

## Store requirements (verified)

The numbers below are read from the stores' own pages, not from blog posts, and each row says which
zdymak target produces it. `zdymak specs` prints the same matrix from the code. **Re-verify before a
release** — store forms change, and a bounced submission is usually a dimension that moved.

Sources: Apple [Screenshot specifications](https://developer.apple.com/help/app-store-connect/reference/screenshot-specifications/)
· Apple [App preview specifications](https://developer.apple.com/help/app-store-connect/reference/app-preview-specifications/)
· Apple [Creative assets specifications](https://developer.apple.com/help/app-store-connect/reference/app-information/creative-assets-specifications/)
· Apple [App Store asset best practices](https://developer.apple.com/app-store/asset-best-practices/) (and the Sketch template it links)
· Google [Add preview assets](https://support.google.com/googleplay/android-developer/answer/9866151)
*(checked July 2026; the iPhone Duo and the creative assets checked 12 October 2026)*

### App Store — screenshots

| Slot | Size | Required? | Target |
|---|---|---|---|
| iPhone 6.9" | 1320×2868 | one iPhone size required if it runs on iPhone | `appstore-iphone-6.9` |
| iPhone 6.5" | 1284×2778 *(or 1242×2688)* | only if you skip 6.9" | `appstore-iphone-6.5` |
| iPhone Duo | outer 1398×2034 *(or 2034×1398)* · inner 2007×2853 *(or 2853×2007)* | optional now; **required from April 2027** for apps built with the iOS 27.1 SDK | `appstore-iphone-duo-outer` / `-inner` (+ `-landscape` of each, same slot) |
| iPad 13" | 2064×2752 | **required** if it runs on iPad | `appstore-ipad-13` (+ `-landscape`, same slot) |
| Mac | 2880×1800 *(16:10; also 1280×800 · 1440×900 · 2560×1600)* | **required** for Mac apps | `appstore-mac` |
| Apple Watch | 422×514 *(or 410×502 · 416×496 · 396×484 · 368×448 · 312×390)* | **required** for Watch apps | `appstore-watch` |

**1–10 per device type · JPEG/PNG · no alpha.** Apple down-scales the largest class to smaller ones, so
6.9" + 13" covers the phone and tablet families. Pick ONE Watch size and use it in every localization.

> **The iPhone Duo** is a book-style foldable: closed, a phone with an outer display (≈466×678 pt @3x);
> opened, an inner display about twice as wide (≈669×951 pt @3x), whose natural open orientation is
> landscape with the fold down the middle. Apple lists all four sizes under ONE "iPhone Duo" display
> type (the API name is reported as `APP_IPHONE_DUO`; Apple has not documented it), so the four targets
> share one slot of ten, merged by vydanne's bridge. Capture every posture on the iPhone Duo simulator
> (Xcode 27.1 or later) with [`--posture`](#--posture--every-way-an-iphone-duo-is-held-ios).
> Closed, iOS 27.1 has no status bar across the top: it stands one in a column down the right edge. A
> simulator capture carries it (`statusBar: false`); on a headless capture `theme: { statusBar: 'column' }`
> draws it ([The closed iPhone Duo: a status column, not a bar](#the-closed-iphone-duo-a-status-column-not-a-bar)).

### App Store — creative assets (iOS 27 / iPadOS 27)

Optional, separate from screenshots and previews, and shown only on iOS/iPadOS 27 or later: a **product
page header** above the app's icon, and a **search results** asset in place of the screenshots search
would otherwise show. Apple calls them "rich images or videos … distinct from the in-use functionality
requirement in app previews and screenshots", so they are branded pictures, not screenshots.

| Asset | Size | Formats | Target |
|---|---|---|---|
| Header image | 3840×1646 (21:9) | JPEG / PNG | `appstore-header` |
| Search image | 3:2, any size from 1920×1280 to 3840×2560 | JPEG / PNG | `appstore-search` (3840×2560 by default) |
| Universal image — one file for both | 5244×2950 (16:9) | **PNG only** | `appstore-universal` |
| Header video | 3840×1646, **30 or 60 fps**, **5–30 s** | .mov / .m4v / .mp4 | `appstore-header-video` (a `reel` destination) |
| Search video | 3:2 from 1920×1280 to 3840×2560, 30 or 60 fps, 5–30 s | .mov / .m4v / .mp4 | `appstore-search-video` (a `reel` destination; 2880×1920 by default) |

**No alpha** in any image. Videos **loop**; search results play them **always muted**, the product page
plays them muted until the visitor unmutes — so a creative video must work silently, and a music bed is
allowed on the header and never heard in search. Apple states no codec and no file-size cap. Its
guidance rules out pricing, discounts, URLs, copyright symbols, awards you have not received, Apple's
own recognitions, and "logos or references to other platforms or marketplaces".

> **Safe areas.** Apple's help pages publish none — only "be sure your focal point artwork is within the
> center of your composition", because one file is cropped differently on iPhone and iPad and in each
> orientation. Apple's **Sketch template** for these assets does carry them, as an "Art Safe Area"
> rectangle on each canvas, and those rectangles are what zdymak lays the graphics out around:
> header 1646×661 at (1097, 493), centred · search 2168×1030 at (836, 765) on 3840×2560, centred ·
> universal 1402×962 at (1921, 660), centred across but **334 px above centre**. They are small
> (about 40% of the height in every case) and that is the template's statement, not a rounding. Check
> the result in App Store Connect's Preview, which shows each device and orientation.

### App Store — App Previews (video)

| Slot | Size | Target |
|---|---|---|
| iPhone (6.9" / 6.5" / 6.3" / 6.1") | 886×1920 portrait | `appstore-preview` |
| iPad (13" / 12.9" / 11" / 10.5") | 1200×1600 portrait | `appstore-preview-ipad` |
| Mac | 1920×1080 landscape only | `appstore-preview-mac` |

**15–30 s** (App Store Connect rejects outside it) · **≤500 MB** · **≤30 fps** · H.264 **High ≤ 4.0** at
10–12 Mbps, or ProRes 422 HQ · `.mov` / `.m4v` / `.mp4` · stereo AAC 256 kbps @ 44.1/48 kHz ·
**up to 3 previews per device family** · poster frame defaults to 0:05 · **no device frame** — Apple
rejects bezels here, which is why `social-reel` must never go in this slot.

> **The iPad trap:** the iPad *preview* is 1200×1600 — nothing like the 2064×2752 iPad *screenshot*.
> Submitting the screenshot dimensions as a preview is a routine rejection.

### App Store — in-app purchase images

An in-app purchase has **two image slots of its own**, on the purchase rather than on the listing, and
only one of them is required.

| Asset | Size | Required? | Target |
|---|---|---|---|
| App Review Screenshot | 640×920 *(see the trap below)* | **required** to submit the purchase | `appstore-iap-review` |
| Promotional image | 1024×1024, 72 dpi, RGB, **flattened, no rounded corners** | only to promote the purchase on the product page, or for win-back offers | `appstore-iap-promo` |

The review screenshot is **never shown to a customer** — a reviewer looks at it once to see where in
the app the item appears — so `appstore-iap-review` renders the interface alone: no bezel, no headline,
no matte. Win-back offers are an auto-renewable subscription feature, so a consumable or a
non-consumable can leave the promotional slot empty and submit fine.

### Google Play — images

| Asset | Size | Required? | Target |
|---|---|---|---|
| Phone screenshots | 1080×1920 (320–3840 px per side, **max 2:1**) | 2–8; min 2 to publish | `play-phone` |
| Tablet screenshots | 2560×1440 (16:9) | recommended for large-screen | `play-tablet` (+ `play-tablet-portrait`, same slots); `play-tablet-7` for the 7" slot |
| Chromebook screenshots | 1920×1080 (16:9), 1080–7680px | at least 4 | `play-chromebook` |
| Wear OS screenshots | 1080×1080 (**1:1**, 384–3840) | **required** for Wear listings | `play-wear` |
| Feature graphic | **1024×500** | **required** | `play-feature-graphic` |
| App icon | 512×512, ≤1 MB, alpha OK | **required** | `play-icon` (from `brand.logo`) |

**JPEG or 24-bit PNG · no alpha** (the icon is the one exception — 32-bit with alpha). The feature
graphic is what carries the promo video: when a video is set, it plays over the graphic at the top of
the listing, so keep the centre clear.

**Styling — read this carefully, the rule differs by form factor:**

- **Wear OS** — a *requirement*: show only the app interface, no device frames, no added graphics.
- **Phone / tablet** — device frames are **recommended against** (it affects eligibility for Play's
  editorial promotion, not acceptance), taglines are allowed up to ~20% of the image, and stylized
  screenshots are permitted.

So a framed, captioned phone set is unlikely to be *rejected*, but the plain set is the safer upload and
the one that stays promotion-eligible — which is why the config below renders both. Status bars should be
tidy either way — no carrier, no notifications, battery/WiFi/signal full — which `statusBar: 'auto'` does.

### Google Play — video

Play takes a **YouTube URL**, never a file: render `play-promo` (1080×1920), upload it to YouTube, then
paste the link in Play Console → Main store listing → Preview video. Keep it **silent** unless the music
is cleared — a ContentID claim can force ads onto the video, and Play forbids ads on listing videos.

<br>

## Destination vs preset

Two independent questions, previously welded into one `target` id:

- **destination** — *will a store accept this?* Pixel size, codec profile/level, duration bounds, alpha,
  file cap. Says nothing about how it looks.
- **preset** — *how does it look?* `full-bleed` · `framed` · `premium`. Says nothing about what a store
  accepts.

Welding them meant "the premium look at Play dimensions" and "App Store validation with my own
transitions" were unsayable. Now they're just fields:

```js
videos: [
  { target: 'appstore-preview' },                       // shorthand — unchanged, still works
  { destination: 'play-promo', preset: 'premium' },     // our matte treatment, Play's dimensions
  { destination: 'play-promo', preset: 'framed',        // …or bring your own vocabulary:
    transitions: ['blur-dissolve', 'push-up', 'flip'],  // scenes without a `cut` cycle these
    effects: ['warm-film'] },
]
```

A destination can refuse a preset. `appstore-preview` + `framed` throws at config time, because Apple
rejects a device bezel in the App Preview slot — better a build error than a review rejection.

### Validation is enforced, not advertised

Every asset is re-measured **after** it's written — `ffprobe` for video, the PNG IHDR for stills — and
**refused** if the destination wouldn't take it:

```
✗ out/appstore-preview.mp4 violates its destination:
    • duration 13.1s is under App Store's 15s minimum
  Fix the config, or pass --force to write it regardless.
```

Checked: exact pixel size (or one of the accepted sizes, or the slot's range — the App Store search
slot takes any exact 3:2 from 1920×1280 to 3840×2560), duration window, frame rate where the store
names one, alpha where forbidden, the file cap (500 MB for App Previews, 1 MB for the Play icon) — and
whether **there is a screen in the screenshot**. A `size:` override is held to the slot's list or
range as well: it used to be compared only with itself, so a size the store never offered passed. It reads the artefact rather than trusting our intent, so a renderer or encoder bug is
caught too. `--force` downgrades it to a warning.

The blank check is on the **capture**, not the composed still, and runs before anything is framed.
One shipped without it — a device frame containing pure white and a status bar, composed from a
capture that came back empty, written with a tick and uploaded to a version that reached App Store
review. zdymak was not wrong to write it: a capture tool photographs what the app draws and cannot
know what it should have drawn. But nothing in the chain was looking at the pixels.

Measuring the composed still was tried first and does not work. A still is a device frame on a
background under a caption, so any measurement of it depends on the composition — a wide crop
catches the background gradient (zdymak's own inset demo layout scores 204 on a frame whose screen
is pure white), and a tight crop catches only screen, where a genuinely sparse screenshot is
indistinguishable from an empty one. Across the portfolio there is no crop at which every blank
scores below every real screen: the quietest real one lands on 9, exactly where the blanks are.

A capture has no frame, background or caption — it is the app's screen and nothing else — so it
needs no crop and no assumption about layout. Two signals, because either alone has a false
positive: **under 400 distinct colours** *and* **over 95% a single colour**. A minimal screen can be
low on colours and a splash can be flat, but a screen that is both drew nothing. Measured: blanks at
1 and 199 colours / 100% and 98.7%; real screens at 781–4727 / 78% down to 9%. `--force` writes it
anyway, like every other rule here.

<br>

## Presets — every target, style and frame

`zdymak specs` prints this table from the code, so it can never drift from what the tool actually
produces. Sizes below were checked against Apple's *Screenshot specifications* / *App preview
specifications* and Google's *Add preview assets* pages.

### Video targets (`targets` / a device's `videos`) → `.mp4`

| Target | Size | Style | Where it goes | Notes |
|---|---|---|---|---|
| `appstore-preview` | 886×1920 | full-bleed | **App Store Connect → App Previews** | One file fills the 6.5" **and** 6.9" slots. H.264 High@4.0. Apple enforces **15–30 s** — zdymak warns outside it. **No device frame** (Apple rejects bezels here). |
| `play-promo` | 1080×1920 | full-bleed | **YouTube**, then the link in Play Console | Play takes a URL, not a file. Any length. Keep it silent unless the track is cleared — a ContentID claim can force ads on, which Play forbids on listing videos. |
| `social-reel` | 1080×1920 | device-framed | web · social · ads | Brand cold-open + end card (`brand.name/tagline/endline/endsub/logo`). Frame follows `theme.frame` (default iPhone — set `'android'` for Android captures). **Never** submit this as an App Preview. |
| `premium-reel` | 1080×1920 | premium matte | web · social · a landscape Mac reel | The Apple editing-vocabulary preset: floating screen on a brand matte, spring-then-freeze dolly, palette-aware cuts. Override `size` for landscape (e.g. `[2880, 1800]`). |
| `appstore-header-video` | 3840×1646 | a `reel` | **App Store Connect → product page header** (iOS 27+) | **`zdymak reel` only** — name it as a reel's `destination`. 30 or 60 fps, 5–30 s, loops, muted by default. `video`/`build` refuse it (see *App Store creative assets* below). |
| `appstore-search-video` | 2880×1920 *(any 3:2, 1920×1280–3840×2560)* | a `reel` | **App Store Connect → search results** (iOS 27+) | **`zdymak reel` only.** Always muted. Defaults below the 3840×2560 ceiling because the ceiling needs H.264 level 6. |

### Image targets (a device's `screenshots`) → no-alpha `.png`

| Target | Size | Store slot | Required? |
|---|---|---|---|
| `appstore-iphone-6.9` | 1320×2868 | iPhone 6.9" — Air, 17/16/15 Pro Max, 16/15 Plus, 14 Pro Max | One iPhone size required if the app runs on iPhone; Apple down-scales 6.9" to the smaller classes |
| `appstore-iphone-6.5` | 1284×2778 *(or 1242×2688)* | iPhone 6.5" — 14 Plus, 13/12/11 Pro Max, XS Max, XR | Only needed if you don't ship 6.9" |
| `appstore-ipad-13` | 2064×2752 | iPad 13" — iPad Pro M5/M4, Air M4/M3/M2 | **Required** if the app runs on iPad |
| `appstore-ipad-13-landscape` | 2752×2064 | the same iPad slot, turned | Optional — only if the layout actually changes on rotation (see `--orientation`) |
| `appstore-iphone-duo-outer` | 1398×2034 | iPhone Duo — the outer display | Optional now; **required from April 2027** for apps built with the iOS 27.1 SDK. Framed by `duo` |
| `appstore-iphone-duo-outer-landscape` | 2034×1398 | the same iPhone Duo slot, outer display turned | Optional |
| `appstore-iphone-duo-inner` | 2007×2853 | the same iPhone Duo slot, inner display upright | Optional. Framed by `duo-inner` |
| `appstore-iphone-duo-inner-landscape` | 2853×2007 | the same iPhone Duo slot, inner display open like a book | Optional — the inner display's natural open orientation |
| `appstore-header` | 3840×1646 | **Product page header** image (iOS 27+) | Optional. A branded graphic around one `hero` capture — see *App Store creative assets* |
| `appstore-search` | 3840×2560 *(any 3:2 from 1920×1280)* | **Search results** image (iOS 27+) | Optional. Without it, search shows your In-App Events, previews and screenshots |
| `appstore-universal` | 5244×2950 | One image for **both** placements (PNG only) | Optional — instead of the two above |
| `appstore-mac` | 2880×1800 | Mac (16:10) | **Required** for Mac apps |
| `appstore-watch` | 422×514 *(or 410×502 · 416×496 · 396×484 · 368×448 · 312×390)* | Apple Watch — Ultra 3 / Ultra 2 / Series 11 / 10 / 9…3 | **Required** for Watch apps. Pick ONE size and use it in every localization |
| `appstore-iap-review` | 640×920 *(or 1242×2208 · 1284×2778 · 1242×2688 · 750×1334 · 640×1136 · 640×960 · 1024×768 · 2048×1536)* | The **App Review Screenshot** on an in-app purchase | **Required** to submit an IAP. Not a listing slot — see the warning below |
| `appstore-iap-promo` | 1024×1024 | The **promotional image** on an in-app purchase | Optional — only if you promote the purchase on the product page, or run win-back offers. Flattened RGB, from `brand.logo` |
| `play-phone` | 1080×1920 | Play phone | 2–8 per form factor; 320–3840 px per side, max 2:1 |
| `play-tablet` | 2560×1440 | Play 7"/10" tablet + Chromebook | Recommended for large-screen visibility |
| `play-tablet-portrait` | 1600×2560 | the same two Play slots, upright | Optional — capture with `--size 1600x2560`, not by rotating |
| `play-tablet-7` | 1920×1080 | Play 7" tablet, a set of its own | Capture the 7" tablet as it is; `-portrait` (1080×1920) turned with `--orientation portrait` |
| `play-chromebook` | 1920×1080 | Play Chromebook, a set of its own (at least 4) | Capture a resizable emulator with `--size 1920x1080 --density 160`; framed by `chromebook` |
| `play-fold` | 2560×1440 | a book foldable open, for a tablet slot or a website set | Framed by `android-fold`; capture with `--posture open` |
| `play-flip` | 1080×1920 | a flip open, for the phone slot or a website set | Framed by `android-flip`; capture with `--posture open` |
| `flip-half-open` | 1080×2636 | a flip half open, a website or styled set only (no store has a slot for it) | Framed by `android-flip`; capture with `--posture half-open` at the display's own size, no `--size` |
| `play-wear` | 1080×1080 | Play Wear OS (1:1) | **Required** for Wear OS listings, min 384×384 |
| `play-feature-graphic` | 1024×500 | Play feature graphic | **Required** even without a video; it's also the promo-video thumbnail, so keep the centre clear |
| `play-icon` | 512×512 | Play app icon | The only target where alpha is allowed |
| `social-card` | 1200×630 | Open Graph / Twitter card | Not a store asset — the image a shared LINK previews with. One file covers og:image, twitter:image, Slack, Discord and iMessage |

Apple takes 1–10 screenshots per device type; Google takes 2–8 per form factor. Both reject transparency
everywhere except the Play icon — zdymak always writes colour-type-2 PNG, so that's handled.

> **The in-app purchase trap:** an IAP's App Review Screenshot looks like a listing screenshot and is
> validated against a different, older table. App Store Connect's help says only that it must "meet any
> of the screenshot specifications your app supports" — but **1290×2796 and 1320×2868 are both refused
> there** with *"The dimensions of one or more screenshots are wrong"*, while the listing slots take
> them without complaint. The purchase form predates those display classes. That is why
> `appstore-iap-review` is its own target rather than a `size:` on a listing one, and why it defaults
> to **640×920** — the size Apple's own IAP documentation asked for when the slot was built. If that
> is refused too, work along its accepted list; they are ordered oldest-first on purpose.

### Styles (`style` on a shot — normally inferred)

| Style | What it draws | Inferred for |
|---|---|---|
| `framed` | The capture inside a device body on the matte, headline on top | Any phone/tablet/watch target |
| `premium` | The capture floating on the matte (no bezel), `fit: 'contain'` so a window shows whole | Frameless targets — Mac/desktop |
| `bleed` | The capture alone, filling the frame; caption only if the scene has one | — set it explicitly (raw Watch shots, **plain Play uploads**) |

### Frames (`theme.frame` — normally inferred from the target)

`iphone`/`phone` (Dynamic Island) · `android` (punch-hole) · `ipad`/`tablet` · `watch` (round body, crown)
· `duo` / `duo-inner` (the iPhone Duo's outer and inner displays) · `laptop`/`chromebook`/`desktop`
(clamshell, dark deck) · `macbook` (space-grey lid + aluminium deck, with real macOS window chrome inside)
· `mac-window` (that window on its own) · `mac` / `none` (no bezel at all — the capture keeps its own
chrome). Inference order: *watch|wear* → `watch`, then **any `play-*` target or *android*** →
`android` (so `play-tablet` gets an Android body, not an iPad one), then *duo-inner* → `duo-inner`, *duo* →
`duo`, then *ipad|tablet* → `ipad`, then *iphone|phone* → `phone`, else none. The clamshell frames are never
inferred — ask for one by name, which in practice means from a `layout` member.

> **The Duo frames are deliberately plain**: a dark body, an even bezel, rounded corners, and the screen
> at the display's TRUE aspect — no Dynamic Island, no camera, no crease. Apple publishes the two
> resolutions and nothing else about the hardware (the outer camera is *reported* top-left, never by
> Apple), so anything more would be a claim made up for a store listing; the radii are proportions
> chosen between the iPhone and iPad frames, in one table in `frames.mjs`, to correct when Apple
> publishes the real ones. Unlike the other frames, the Duo keeps its shape whatever capture it is
> given: a capture of another shape is cropped to fit, and the build says so
> (`⚠︎ … not the shape of the Duo's outer display — cropped to fit`), because a Duo body that followed
> a 6.9" capture would be a tall phone labelled Duo.

> `macbook`/`mac-window` crop the capture's OWN title bar (`screencapture -l` includes it) and draw a
> consistent one, so every Mac shot carries the same chrome at the same weight. Prefer `macbook` in a
> device cluster: bare `mac` has no body, so it floats as an anonymous screen that reads as any laptop.

### `fold`: the half-open iPhone Duo in 3D

A capture taken with `--posture half-laptop` or `half-book` is flat, and the flat `duo-inner` frame shows
it as a phone opened flat. A scene's `fold` key draws the Duo standing half open instead, in
perspective, so the shot shows the posture the layout was made for: the board lying flat where the
finger taps and the lid standing up, or two pages in a V.

```js
duoLaptop: {
  capturesDir: './captures/ios-duo-laptop',
  scenes: [{ id: 'midgame', title: 'Play it like a laptop', fold: 'laptop' }],
  screenshots: [{ target: 'appstore-iphone-duo-inner', theme: { statusBar: false } }],
},
duoBook: {
  capturesDir: './captures/ios-duo-book',
  scenes: [{ id: 'hard', title: 'Or like a book', fold: { posture: 'book', hinge: 136 } }],
  screenshots: [{ target: 'appstore-iphone-duo-inner-landscape', theme: { statusBar: false } }],
},
```

`fold` is `'laptop'` or `'book'` (the `--posture` names `'half-laptop'` and `'half-book'` work too), or
an object with a `posture` and any of these, each with a default per posture:

| Option | Laptop | Book | Range | What it moves |
|---|---|---|---|---|
| `hinge` | `110` | `136` | 60 to 180 | The angle between the two halves, in degrees. It need not be the angle the capture was taken at. |
| `elev` | `24` | `12` | 0 to 80 | How far above the device the camera stands, in degrees. Higher shows more of the laptop's base. |
| `yaw` | `0` | `0` | -60 to 60 | The camera's turn around the device, in degrees; positive looks from the right. |
| `dist` | `3.4` | `3.4` | 1.5 to 20 | The camera's distance, in multiples of the capture's short side. Further is flatter. |
| `crease` | `0.16` | `0.16` | 0 to 1 | How dark the soft shade along the fold is. `0` leaves every screen pixel exactly the capture's. |

**The screen is the real capture.** Each half of the display is the capture's own pixels, carried onto
that half's plane by a homography and sampled smoothly; zdymak draws the body around them (the metal
sides, lit from above, the bezel and the rim) and nothing on the screen apart from the light where it
bends (`crease`). The body is as plain as the flat Duo frame: no island and no camera.

What holds, and what is refused:
- **The framed style on the inner display only**: `appstore-iphone-duo-inner` (the laptop, a tall
  capture) and `appstore-iphone-duo-inner-landscape` (the book, a wide capture). A scene with `fold` on
  any other frame fails and names the shot; so does a laptop scene given a wide capture or a book scene
  given a tall one. A `bleed` (plain) shot of the scene shows the capture alone, as always.
- **The shot is the target's exact size**, on the theme's ground with its glow and vignette, the caption
  in its usual band at the top: the device takes the band the flat Duo body would take, as tall as that
  body and nearly the frame's width, so a half-open shot sits beside the flat ones in one set.
- **Screenshots only.** A `layout` member, a reel and a video draw the Duo flat; `layout` and `fold` on
  one scene is a config error. A misspelt posture or an option out of range fails at config load.
- `npm run check:fold3d` holds it: the projection against an independent camera, the halves at the
  hinge angle, the screen's colour against the capture's, the size and placement, even metal edges, and
  the flat frame unchanged for every scene without `fold`.

### `layout` — several captures in ONE shot ("works on every device")

Every style above renders **one** capture per slot. A `layout` scene renders **several**: each member
brings its own capture and its own frame, and they compose into a single device cluster under a shared
headline. The members can come from different platforms — that is the point.

```js
scenes: [{
  id: 'devices',
  title: 'Your decks, every device.',
  sub: 'Learn anywhere you are.',
  layout: [
    { image: './android/captures-tablet/today.png',    frame: 'tablet',  x: 0.30, y: 0.66, w: 0.34 },
    { image: './android/captures-tablet/discover.png', frame: 'laptop',  x: 0.56, y: 0.62, w: 0.44 },
    { image: './android/captures/study.png',           frame: 'android', x: 0.80, y: 0.72, w: 0.16 },
  ],
}]
```

- **`x` / `y` / `w` are FRACTIONS of the output canvas, never pixels.** One layout therefore renders into
  a portrait App Store slot and a landscape Play large-screen slot without being re-authored.
- **Array order is depth** — the first member is furthest back, the last sits in front. There is no
  z-index; read the array top to bottom.
- **The cluster auto-fits.** It is measured after drawing and scaled to fill the band under the caption,
  so the arrangement you author survives any aspect ratio while its overall size adapts. Set
  `theme.clusterFit: false` for raw fractions, `theme.clusterPad` to change the margin (default `0.06`).
- **Members degrade individually.** One whose capture is missing is skipped, the rest still render, and
  the drop is printed — a cluster is safe to configure before every platform has been captured.
- **`frame: 'mac'`** (or any unframed id) draws the capture with no added body, for captures that already
  carry their own window chrome.

> A cluster laid out side by side fills a landscape slot well and leaves vertical air in a tall portrait
> one — that is geometry, not a bug. When a portrait slot deserves a different arrangement, give that
> device its own `scenes` with a stacked layout; the auto-fit handles the rest.
>
> A cluster is a *composed graphic*, so it belongs in an **App Store** set or on your own site — **not**
> in a Play listing, where Google asks for interface-only shots. And keep it honest per store: a cluster
> of Apple hardware inside a Play listing advertises a competitor's platform.

> **Two compliance rules worth repeating**, because they pull in opposite directions:
> **Apple** wants an App Preview to be footage *from inside the app* with no device frame — use
> `appstore-preview` (and `examples/preview.config.mjs` for a captions-free, real-footage cut).
> **Google** requires interface-only shots for **Wear OS**, and recommends against frames elsewhere —
> see *Store-compliant Play screenshots* below. Styled output belongs on your own site and in ads.

<br>

## Screenshots & multiple devices

Videos are only half the set. `zdymak build` also renders **store screenshots** for each device you
configure, at each store's exact dimensions, as **no-alpha PNGs** (App Store & Play reject alpha). Each
device points at its own captures; scenes with no matching capture are **skipped cleanly**, so an app lists
only the devices it actually ships. **The style is inferred from the target**, so a device is usually just
its captures + target(s):

```js
devices: {
  iphone: { capturesDir: './shots/iphone', suffix: '', screenshots: [{ target: 'appstore-iphone-6.9' }] },
  ipad:   { capturesDir: './shots/ipad',   suffix: '', screenshots: [{ target: 'appstore-ipad-13' }] },
  mac:    { capturesDir: './shots/mac',     suffix: '', screenshots: [{ target: 'appstore-mac' }] },        // window on the matte
  watch:  { capturesDir: './shots/watch',   suffix: '',
            scenes: [{ id: '01-study' }, { id: '02-answer' }],   // per-device scene override (raw, no caption)
            screenshots: [{ target: 'appstore-watch', style: 'bleed', size: [422, 514] }] }, // override: raw fill
  android:{ capturesDir: './shots/android', suffix: '', screenshots: [
            { target: 'play-phone' }, { target: 'play-tablet' },
            { target: 'play-wear' },                             // 1080×1080 square, round watch body
            { target: 'play-feature-graphic' } ] },              // the 1024×500 Play banner (not per-scene)
  // a device may also carry `videos: [{ target: 'premium-reel', size: [2064, 2752] }]` at its own dimensions
},
```

**Inferred style** (override per shot with `style`): a **framed** device — iPhone (Dynamic Island), Android
(punch-hole), iPad/tablet, Watch ring — for phone/tablet/watch targets; a **premium** window-on-the-matte for
Mac/desktop (its capture is already a window, so `fit: 'contain'` shows the whole thing). Screenshots put the
**caption on top** by default. Override any of it via `stillTheme` / a per-shot `theme`, or `style: 'bleed'`
for a raw full-frame shot (Watch). **`play-feature-graphic`** is special: one 1024×500 brand banner (logo +
tagline + a tilted hero device), not a per-scene screenshot.

Commands:

```sh
zdymak build          # EVERYTHING: top-level videos + every device's screenshots (+ device videos)
zdymak screenshots    # just the per-device screenshots
zdymak video          # just the top-level video targets
zdymak reel           # LIVE-FOOTAGE montage (real motion) from the `reel` block — see below
zdymak build --clean  # wipe the output folder first, so ONLY this run's assets remain (no stale files)
```

**`--clean`** (on `build` / `screenshots` / `video` / `capture`) empties the target folder before writing,
so a removed target or renamed scene can't leave a stale screenshot behind — every file is produced by this
run. On `capture` it clears only stale PNG/MOV captures, never subfolders.

**`--build`** (iOS `capture`) builds into Xcode's own DerivedData for the project: the one folder per repo that
`xcodebuild archive` and Xcode already use, so a capture reuses their work and leaves no copy behind. Pin another
folder with `--derived-data <dir>`. Versions before 0.26 built into `<out>/.dd` in every output folder, 2–6 GB each;
delete those.

`--configuration <name>` (with `--build`) builds that Xcode configuration instead of `Debug`, for the build, the
build-settings lookup and the install alike: any configuration the scheme defines works, such as `--configuration Release` or a Release-like one made for screenshots.

**One build for a set of captures** (iOS `capture`): `--app-out <file>` (with `--build`) writes the built app's
path and a newline to `<file>`, and every `--build` run prints it as `▸ app: <path>`. The other captures of the
set install that app with **`--app <path.app>`** instead of building again: no xcodebuild, the simulator booted
only if it is not running, the app installed over any older copy. `--bundle` may be left out with `--app`: the
bundle id is read from the app's `Info.plist`, and a `--bundle` that names another app is an error. `--app` and
`--build` are one or the other, and `--app` needs `--states`. A simulator build runs on any simulator of the same
architecture, so the app built for an iPhone also installs on an iPad.

```sh
zdymak capture --platform ios --arg -screen --states a,b,c --device 'iPhone 18 Pro Max' --out shots/iphone \
  --build --project App.xcodeproj --scheme App --app-out build/app-path.txt
zdymak capture --platform ios --arg -screen --states a,b,c --device 'iPad Pro 13-inch (M5)' --out shots/ipad \
  --app "$(cat build/app-path.txt)"
```

A script that drives the app itself rather than through `--states` gets the same two halves from the package:
`openIosSim({ udid?, device?, app?, bundle? })` finds the simulator as `capture` does, boots it only when it is not
running and installs the app; `closeIosSim(sim, { keep? })` shuts it down only if `openIosSim` booted it.

```js
import { openIosSim, closeIosSim } from 'zdymak';
const sim = openIosSim({ device: 'iPhone 18 Pro Max', app: 'build/Debug-iphonesimulator/App.app' });
try { /* simctl launch sim.udid sim.bundle … */ } finally { closeIosSim(sim); }
```

A script that holds the iPhone Duo in each [posture](#--posture--every-way-an-iphone-duo-is-held-ios) itself gets
`--posture`'s helpers too: `postureOf(name, hinge?)` gives a posture (`POSTURES` lists them), `enterPosture(udid,
posture)` folds and turns the phone into it, `shootPosture(udid, posture, file)` photographs the screen that is on
and refuses a shot of the wrong shape, and `leavePosture(udid)` hands the phone back closed and upright.

```js
import { openIosSim, closeIosSim, postureOf, enterPosture, shootPosture, leavePosture } from 'zdymak';
const sim = openIosSim({ device: 'iPhone Duo', app: 'build/Debug-iphonesimulator/App.app' });
try {
  const posture = postureOf('half-laptop');
  enterPosture(sim.udid, posture);
  shootPosture(sim.udid, posture, 'shots/half-laptop.png');
} finally { leavePosture(sim.udid); closeIosSim(sim); }
```

`zdymak specs` lists every image target and its exact dimensions. A device that only ships iPhone simply
omits the others — that's the "use only part of it" contract.

### The closed iPhone Duo: a status column, not a bar

Closed, the iPhone Duo has no status bar across the top. iOS 27.1 reserves a column **84 pt wide down the
right edge** of the 466×678 pt outer display, full height, and the app gets the other 382 pt. Top to
bottom it holds the camera, the clock, and one round glyph: Wi-Fi inside a ring that is the battery, with
the cell signal as four dots in the ring's open foot (measured on the iPhone Duo simulator, Xcode 27.1).
Below that the column belongs to the app. `statusBar: 'auto'` cannot draw this, and on such a capture it
would take the app's flat top rows for a band, so the closed Duo's shot opts in:

```js
duoOuter: {
  capturesDir: './captures/ios-duo-outer',
  screenshots: [{ target: 'appstore-iphone-duo-outer', theme: { statusBar: 'column' } }],
},
```

The capture reserves the column as a flat band of the app's own edge colour, the way a headless capture
reserves the top inset. zdymak paints the clock and the glyph at the top of it (full battery, full
signal, `statusBarTime` for the clock, the glyph colour picked light or dark from the band), sized from
the capture's width as the Duo's 466 pt. **It draws nothing unless the right edge is a band of identical
pixels over the top 160 pt that is wide enough to hold the clock and the ring**, so app pixels are never
covered; a capture without one is left exactly as it is. Three things it deliberately does not do: draw
the camera (a punch-hole in the glass that Apple publishes no measurements for), copy the simulator's
charging bolt and empty-signal dots, or guess at landscape (where iOS stands the column when the closed
Duo is turned has not been measured, so a landscape capture is left alone).

The simulator it was measured on showed `09:41`: its region kept a 24-hour clock (its Safari spelt
"Favourites"), not something the Duo does. The default stays `9:41`, like every other shot zdymak draws a
clock into; `statusBarTime` sets either.

<br>

## Store-compliant Play screenshots

Apple and Google want **opposite** things from a store screenshot, and it's worth getting right:

- **App Store** — marketing styling is expected: device frames, headlines, branded backgrounds.
- **Google Play** — the [asset guidance](https://support.google.com/googleplay/android-developer/answer/9866151)
  says the opposite: *"Do not position the screenshots within device frames, or include additional text,
  graphics, or backgrounds that are not part of the interface of the app."* For **Wear OS** it's stated as a
  requirement. Google *does* ask for a tidy status bar: *"Do not show service providers or notifications.
  The battery, WiFi, and cell service logos should be full."*

So render the Play set plain, and keep the styled one for your site and ads — `dir` lets one target do both:

```js
android: {
  capturesDir: './android/captures',
  screenshots: [
    // what you upload: app interface only, clean status bar, cropped from the bottom
    { target: 'play-phone', dir: 'play-phone-plain', style: 'bleed', caption: false, theme: { anchor: 'top' } },
    // what you put on the landing page / in ads
    { target: 'play-phone' },
    { target: 'play-feature-graphic' },
  ],
},
```

`caption: false` drops the headline; `style: 'bleed'` drops the frame and matte; `dir` keeps the two sets
from overwriting each other. The status bar comes free — see `statusBar` in the theme options above.

**Why the status bar needs drawing at all:** an Android Compose capture (`captureToImage()`) grabs the
app's window only. An edge-to-edge app still reserves the status-bar inset, so the shot has an empty band
where the clock and battery belong — the system UI is a separate window and never lands in the PNG. iOS
XCUITest captures the whole screen, so its shots already have one. zdymak detects that blank band and
paints a clean bar into it, at the capture's own density, never over app pixels.

<br>

## App Store creative assets — the header and search images (iOS 27)

`appstore-header`, `appstore-search` and `appstore-universal` are **branded graphics**, like the Play
feature graphic: one image each, built from the brand — `brand.logo` + `brand.name` as the lockup,
`brand.tagline`, the `brand.fan` cards — and **one hero capture**. What is different is that the store
crops them, differently on iPhone and iPad and in each orientation, so the layout is built around the
**art safe area** from Apple's own template (see *Store requirements* above):

- the lockup and tagline sit **wholly inside** the safe area, in its left part, sized to fit it (a tagline
  keeps one line per sentence, and wraps only when that buys a third more size — localized taglines
  from `$brand` fit the same way);
- the hero sits in its right part, centred on it vertically, and runs **out to the right** past it —
  so the half nearest the words is the half every crop keeps;
- the fan stands **outside** it, in whichever margin holds bigger cards (left of it on the header and
  universal, under the words on the search card), running off the bottom edge.

**Give it a landscape hero.** A phone frame squeezed into a 21:9 strip is a small upright rectangle in a
sea of matte; a real landscape screen fills the strip, and it is the "firsthand experience" Apple asks
the search image to show. Name it with `hero` — a scene id of the device, or a path:

```js
devices: {
  appstoreCreative: {
    capturesDir: './captures/tablet',            // landscape captures (a Play tablet set does nicely)
    scenes: [{ id: 'table' }],
    screenshots: [
      { target: 'appstore-header', hero: 'table' },
      { target: 'appstore-search', hero: 'table' },           // 3840×2560; `size: [1920, 1280]` for the minimum
      // { target: 'appstore-universal', hero: 'table' },     // or ONE 5244×2950 PNG for both placements
    ],
  },
},
```

- **The hero is the bare screen** when it is landscape — rounded, shadowed, no bezel — so a capture taken
  on any device advertises no particular hardware (Apple rules out "references to other platforms").
  `frame: 'ipad'` (or any frame id) asks for a body; `frame: 'none'` forces none. A portrait hero gets
  the iPhone frame by default.
- **Without `hero`**, the first *landscape* capture of the device is used, else the first capture. A
  `hero` that is named and missing is an **error**, never a fallback.
- **`fan: false`** on the shot leaves the cards out; **`fan: [paths]`** deals those cards instead of
  `brand.fan`, so a header can show a whole hand while the feature graphic keeps its three.
- **`hand: 'below'`** puts the cards centred along the bottom instead of in a margin: the words and the
  hero become one group centred across the upper part, and the hand rises from below the bottom edge,
  sized so every card stays inside the iPhone's crop (about 8% lost each side) and only the bottom edge
  cuts it. A hand in the margin is outside the safe area most devices show, and can lose a card to the
  canvas's side.
- **`heroCrop: [x, y, w, h]`** uses that rectangle of the hero capture, in its pixels — the table alone,
  without the app's header and controls round it.
- **`ground: { image, anchor, blur, tint, scrim }`** stands the graphic on a picture instead of the matte: the
  app's own room or scene art, cover-filled, `anchor` choosing the band (0 top, 1 bottom), blurred by `blur` of
  the canvas width (0.007 by default) so it reads as depth, `tint` laid over it to bring it to a mid tone, and
  `scrim` a band under the words that fades out before the hero. Mock it on a light and a dark page too.
- **`heroFeather: 0.08`** draws the hero bare, its edges fading into the ground over that share of its size,
  and lets it stand the canvas's full height: a board cut from a scene set in the same world as the ground,
  where a rounded, shadowed card would read as a screenshot stuck on a wall.
- **`lockup: { logo: false, nameFont, nameScale, taglineFont, title, sub }`** leaves the icon out of the lockup (the store
  prints the icon and name just under the header, and both together read as the name twice), sets the name
  and tagline in the app's own font files, sizes the name (`nameScale`, 1 by default) and colours them.
- **The background is the shot's `theme`**: `theme: { matteTop, matteBottom }` on the shot, so a header
  can stand on a different ground from the screenshots. Pick one that holds up on both a light and a
  dark App Store page — a mid tone, not near white or near black — and that the hero is not the same
  colour as.
- **Not drawn: `brand.endsub`.** It is the end card's honest-offer line, and Apple's guidance for these
  assets rules out pricing and asks for "a short phrase that enhances your visual" — the tagline is
  that phrase. The feature graphic's pixel knobs (`fanX`/`fanY`/`fanHeight`, `textOffsetY`) do not
  apply either; the layout is placed from the safe area.
- The store draws the app's **icon and name below the header** anyway; the lockup is there for the
  crops and for the search card and the universal asset, where it may be the only name on the picture.
- **`dir`** puts a graphic in its own folder, so two of the same target (say, a full-size and a minimum
  search image) do not overwrite each other. Without it the file is `<out>/<target>.png`, as always.

### The header and search videos

Both are built by **`zdymak reel`** from real footage, never by `video`/`build` (which refuse them —
those commands pan over screenshots, and a portrait shot cropped to 21:9 is a sliver of a screen). Point
a reel entry at the slot with `destination`, and it is **measured after the encode** — size (the header's
one size, or the search slot's 3:2 range), the 5–30 s window, and 30 or 60 fps:

```js
reel: [
  { name: 'vinto-header', destination: 'appstore-header-video', sceneDur: 4, transition: 'dissolve',
    theme: { bleed: true },                               // landscape footage, full frame
    segments: [{ clip: './clips/tablet-round.mov' }, { clip: './clips/tablet-king.mov' }] },
  { name: 'vinto-search', destination: 'appstore-search-video',   // 2880×1920 unless `size` says otherwise
    theme: { bleed: true }, segments: [{ clip: './clips/tablet-round.mov', dur: 8 }] },
]
```

- The destination fills in what the entry leaves out — `size`, `fps` (30; set `fps: 60` if you want it),
  `level` — and sets `theme.frame: false`, because the reel's default iPhone bezel round a landscape clip
  is a phone lying on its side. An explicit `theme.frame` still wins.
- A reel **named** after a video target (`name: 'appstore-preview'`) answers to it the same way, so the
  App Preview cut is now measured against the 15–30 s window too.
- **Sound**: none is needed. Search plays the video muted, always — zdymak warns that a bed there is
  never heard. The header is muted until the visitor unmutes, so a bed is allowed and optional.
- **It loops**: end on a frame that cuts cleanly back to the first.
- **The H.264 level follows the frame size**: a 3840×1646 reel is level 5.1 (5.2 at 60 fps), never
  stamped with the 4.x a phone reel uses. The search video defaults to 2880×1920 because its 3840×2560
  ceiling exceeds what H.264 allows below level 6, which many decoders refuse and Apple does not mention.
- **It is a big encode.** 3840×1646 is about three and a half times the pixels of an 886×1920 App
  Preview, and the reel encodes with `-preset slow`. Build it on its own (`--only <name>`), not alongside
  other heavy jobs on a small machine.

<br>

## Localized screenshot sets

Both stores let you upload a different screenshot set per locale, and localized shots convert better than
English ones. Add a `captions` block — each locale is either a JSON file (hand it to a translator, or
generate it from the app's own i18n catalog) or an inline table:

```js
captions: {
  de: './captions/de.json',
  fr: { welcome: { title: 'Apprenez n’importe quoi.', sub: 'Retenez-le pour de bon.' } },
},
```

```json
// captions/de.json — scene id → the caption to draw
{
  "welcome": { "title": "Lerne alles.", "sub": "Und behalte es." },
  "study":   { "title": "Abrufen, kurz bevor du vergisst." },
  "$brand":  { "tagline": "Lerne alles." }
}
```

```sh
zdymak screenshots                 # base set + every configured locale
zdymak screenshots --locale de,fr  # just those two (an unconfigured locale is an error, not a no-op)
zdymak screenshots --locale en     # the base set alone (the source locale names the base set, no caption locale)
```

The locale also picks the fonts behind your brand face and how a line wraps: simplified and traditional Chinese are drawn
with Chinese fonts, Japanese with a Japanese one, and both wrap at a clause or a word though they have no spaces. A
headline too long for the picture is set smaller until it fits.

The base (source-language) set stays where it always was; each locale lands in `<out>/<locale>/<target>/`,
same filenames, ready to drop into that locale's store listing. Rules worth knowing:

- **A scene a locale doesn't translate keeps its base caption** — a shot with the source headline beats an
  empty slot — and every fallback is printed at the end of that locale's run, never silently.
- **`$brand`** is the one reserved key: it localizes the wordmark copy on the **feature graphic**
  (`name` / `tagline` / `endline` / `endsub`). Colours, logo and captures stay global.
- **Screenshots only.** Videos aren't re-rendered per locale — stores take localized stills far more often
  than localized previews, and each video is a multi-minute encode.

<br>

## Transitions & effects (social-ad mode)

Store previews want restraint; **social ads** legitimately want range. Both come from the same registries,
and every one is chosen **per scene** — so one config can hold a disciplined store cut and an expressive
ad cut side by side.

```js
scenes: [
  { id: 'welcome', title: 'Learn anything.' },                          // default: a hard cut
  { id: 'study', title: 'Recall it.', cut: 'flip', push: true },        // flip in, and the one camera move
  { id: 'answer', title: 'In context.', cut: 'push', effect: 'warm-film' },
  { id: 'offer', title: 'Buy once.', cut: 'dissolve' },                 // spend a dissolve on the meaning change
],
timing: { bpm: 112, beatsPerCut: 4 },                                    // cuts land on the beat
```

**`cut` names how the video gets INTO that scene.** The default is `cut` — a single frame — because a
montage that reaches for a different decorative transition at every boundary is the loudest amateur tell.
Use `auto` for a deterministic rotation that stays mostly plain, or name one yourself:

| id | duration | what it reads as |
|---|---|---|
| `cut` | 0.04s | Hard cut — instant change of subject (default) |
| `dissolve` | 0.45s | Cross-dissolve — a change of meaning, or a bookend |
| `cinematic-dissolve` | 0.70s | Dissolve with a slow breath of scale |
| `match-cut` | 0.28s | Match cut — snaps early, then holds (subjects that rhyme) |
| `fade-through-black` | 0.70s | Dip to black — a chapter break |
| `dip-to-white` | 0.60s | Dip to white — a lighter chapter break |
| `soft-flash` | 0.35s | Soft white bloom over the cut |
| `slow-zoom-through` | 0.60s | Push in through the cut |
| `pull-out` | 0.60s | Pull back through the cut |
| `soft-zoom-punch` | 0.30s | Fast scale punch — energy on the beat |
| `frame-fill` | 0.50s | The incoming frame scales up to fill |
| `push` | 0.42s | Push — navigation within the app |
| `push-up` | 0.42s | Push upward - a feed or story advancing |
| `page-slide` | 0.50s | The incoming page slides over the outgoing one |
| `warp-slide` | 0.45s | Slide with a stretch — speed you can feel |
| `whip-pan` | 0.34s | Whip pan — a blurred swing between subjects |
| `polaroid-drop` | 0.55s | The incoming frame drops in and settles |
| `blur-dissolve` | 0.55s | Defocus out, focus in - the premium app-ad standard |
| `zoom-punch` | 0.40s | Radial zoom-blur through the cut - the beat-drop cut |
| `clean-line-wipe` | 0.45s | Hard-edged linear wipe |
| `edge-wipe-soft` | 0.50s | Soft-edged wipe — the seam is feathered |
| `iris-circle` | 0.55s | Iris — the incoming frame opens from a point |
| `iris-split` | 0.55s | Two irises open and meet |
| `mirror-split` | 0.50s | The outgoing frame splits apart down the middle |
| `heart-wipe` | 0.60s | Heart-shaped reveal |
| `flip` | 0.50s | Card flip — same object, other side |
| `spin-3d` | 0.55s | Spin — the frame swings past the camera and the next swings in |
| `page-peel` | 0.60s | The outgoing page peels away from the corner |
| `tearing-paper` | 0.65s | The outgoing frame tears in two and parts |
| `light-leak-wipe` | 0.60s | A warm light leak sweeps the cut |
| `glare-sweep` | 0.50s | A lens-flare streak crosses the cut |
| `floodlight-sweep` | 0.60s | A warm stage light swells across the cut |
| `clouds-wipe` | 0.70s | Soft billows part to reveal |
| `glitch-cut` | 0.36s | RGB split + scanlines — a deliberate digital break |

**`effect` is the per-scene look.** A `grade` is a CSS filter applied to the capture; an `overlay` is drawn
over the finished frame. Effects are **reel-only** and never touch store screenshots — Google requires Play
shots to show the interface unaltered, so grade your ads, not your listing.

| id | kind | look |
|---|---|---|
| `none` | — | No effect |
| `bw` | grade | Black & white |
| `sepia` | grade | Sepia |
| `cool` | grade | Cool cast |
| `vibrant` | grade | Vibrant |
| `soft-faded` | grade + overlay | Soft faded film |
| `warm-film` | grade + overlay | Warm film |
| `duotone` | grade + overlay | Duotone |
| `vignette` | overlay | Vignette — darkens the corners |
| `soft-glow` | overlay | Soft glow — light blooms out of the highlights |
| `dreamy-haze` | grade + overlay | Dreamy haze - soft-focus bloom |
| `bokeh` | overlay | Bokeh — drifting out-of-focus lights |
| `glare` | overlay | Glare — a static lens streak |
| `floodlight` | overlay | Floodlight — a warm pool of stage light |
| `light-leak` | overlay | Light leak — warm bleed from the edge |
| `film-grain` | overlay | Film grain |
| `scanlines` | overlay | Scanlines — CRT texture |
| `dust-scratches` | overlay | Dust & scratches — projected-print wear |
| `camera-shake` | overlay | Camera shake - handheld energy |
| `letterbox` | overlay | Letterbox - cinematic bars |
| `falling-snow` | overlay | Falling snow |
| `sparkles-fireflies` | overlay | Sparkles / fireflies |
| `heart-drift` | overlay | Drifting hearts |
| `confetti-drift` | overlay | Drifting confetti |
| `clouds-drift` | overlay | Drifting clouds |

Adding one is a single entry in `src/transitions.mjs` / `src/effects.mjs` — `paint(ctx, prev, next, p)` and
`overlay(ctx, { W, H, t, p })` are pure functions over a canvas, so nothing in the render loop changes. The
type guard fails the build if a registered id isn't declared in `types/index.d.ts`.

Everything random is derived from a hashed index rather than `Math.random()`, so a re-render is
bit-identical — you can diff two cuts of a video and see only what you actually changed.

<br>

## Live-footage reel — real motion, not Ken Burns

The video *targets* above animate a **static screenshot** (a subtle dolly) — inherently Ken Burns. For a
genuinely premium reel, feed **real motion**: `zdymak reel` composites short **recordings** of your app (or
an image sequence) on a clean matte, floats each with a rounded frame + soft shadow, puts the headline **on
top**, and **cross-dissolves** between beats — the restrained, Apple-App-Preview language. The matte defaults
to **light** (consistent with the store screenshots) and stills get a slow, never-freezing push-in.
Source-agnostic, like the two screenshot modes: each segment's footage can be **brought by you** or
**captured** by `zdymak capture --record`.

```js
reel: {
  size: [1080, 1920], bpm: 120, beatsPerCut: 4,   // hold = beatsPerCut × 60/bpm seconds per segment
  transition: 'dissolve',                          // default; 'cut' for beat-matched hard cuts
  music: { path: './bed.mp3', volume: 0.9, fadeIn: 0.6, fadeOut: 0.8 }, // optional, faded
  // theme: { bgTop: '#0e1a12', bgBottom: '#0b0b0a', label: true },     // override to a DARK bed if you want
  segments: [
    { clip: './rec/study.mov',   caption: { title: 'Recall it.', sub: 'Right before you forget.' } },
    { images: ['a.png', 'b.png'], caption: { title: 'Many cards.', sub: 'One page.' } }, // multi-photo page
  ],
}
```

- **`clip`** = a recording (real motion). **`image`** / **`images`** = one still or a sequence shown within
  the segment (a "multiple photos per page" beat). Each segment may carry its own **`dur`** (seconds, overriding
  `sceneDur` — a two-second title card beside a six-second round), and a clip may carry **`from`** (seconds into
  the take to start at, so one long recording supplies several beats) and **`speed`** (`2` plays the footage at
  twice the pace; the recording is re-timed, never the app). **`transition`** = `dissolve` (default) or `cut`. The screen
  sits in an **iPhone frame** by default (`theme.frame`: `'phone'` | `false` for a bare rounded screen). Matte
  colours / `inset` / `radius` / `shadow` / caption anchor default to a clean **light** look; override via the
  reel `theme`. Run `zdymak reel` → `<out>/reel.mp4`.
- **Compliant App Store App Preview** — Apple's in-store slot wants *real footage, full-bleed, no device
  frame*. Point the reel at recordings (not stills) with `theme: { bleed: true }`, `size: [886, 1920]`,
  `level: '4.0'`, and no captions. (The framed light reel above is the marketing/social asset, not the slot.)

### Several cuts from one config

`reel` also takes an **array**. The same footage usually has to ship more than one way — an App Preview
at 886×1920 that keeps the score, a Play promo at 1080×1920 that must be silent — and `size`, `music`
and `segments` are exactly the fields no flag can override. Give each entry a `name`; it becomes
`<out>/<name>.mp4`.

```js
reel: [
  { name: 'appstore-preview', size: [886, 1920], level: '4.0', sceneDur: 20,
    theme: { bleed: true }, music: { path: './assets/bed.mp3' },
    segments: [{ clip: './rec-ios/play.mov' }] },
  { name: 'play-promo', size: [1080, 1920], sceneDur: 27,       // silent: YouTube ContentID
    theme: { bleed: true },
    segments: [{ clip: './rec/play.mp4' }] },
]
```

`zdymak reel` builds **every** entry; `--only appstore-preview` builds one (an unknown name is an
error, not a silent no-op). `--name` still renames a lone reel, but is refused as a rename when
several are selected — it would make them overwrite each other. A single object still works and still
writes `reel.mp4`; unnamed entries in an array become `reel-1`, `reel-2`, …

**A reel is measured against the slot it is for.** An entry whose `name` is a video target id (as
`appstore-preview` and `play-promo` above), or which says `destination: '<id>'`, is checked after the
encode exactly like a `video` target — size, the duration window, frame rate where the store names one —
and refused on a violation (`--force` writes it anyway). An entry with neither is not measured, as
before. The destination also fills in the `size`, `fps` and `level` the entry leaves out.

## Where each file goes

- **App Store** — `appstore-preview.mp4` → App Store Connect → your app → *(localization)* → **App
  Previews**. One 886×1920 file fills **both** the 6.5" and 6.9" slots. Optional at launch; screenshots
  alone are a valid submission.
- **Google Play** — Play takes a **YouTube URL**, not a file. Upload `play-promo.mp4` to YouTube, then
  paste the link in Play Console → Main store listing → **Preview video**.
- **Web / social** — `social-reel.mp4` (**device-framed**: iPhone bezel + logo bookends) or
  `premium-reel.mp4` (**premium**: matte + vignette + label pills). For your website, X / Instagram /
  TikTok, or YouTube. **Never** put either in the App Store App Preview slot — the bezel/label make them
  marketing assets, not App Previews; that's what the full-bleed `appstore-preview` is for.
- **App Store creative assets** (iOS 27+) — `appstore-header.png` / a reel with `destination:
  'appstore-header-video'` → App Store Connect → your app → **product page header**; `appstore-search.png` /
  `appstore-search-video` → **search results**; or `appstore-universal.png` for both (tick *Use header asset
  in search results*). Optional; they can also go through Asset Library as a standalone submission.
- **iPhone Duo** — `appstore-iphone-duo-*/` → the **iPhone Duo** screenshot slot (all four targets share it,
  ten at most between them).

> **Three styles, one config.** Every target reads the same `scenes`; the style is fixed per target:
> - **full-bleed** (`appstore-preview`, `play-promo`) — the screen fills the frame; required for App Previews.
> - **device-framed** (`social-reel`) — an iPhone bezel + brand background + logo cold-open/end-card.
> - **premium** (`premium-reel`) — the **Apple editing-vocabulary** preset: every screen floats on a brand
>   matte with a soft glow + vignette, a motion-then-freeze spring dolly, **palette-aware cuts** (hard cut
>   within a palette, dissolve only at a shift), and a bottom title **pill**. Tune it with the optional
>   `theme` block (matte colours, `vignette`, `inset`, `handle`, cut timings) — brand-driven defaults apply
>   if you omit it.

<br>

## Middleware — your own checks around any command

A pipeline has rules that belong to your app, not to zdymak: "never frame a capture from a build that was not signed off",
"copy the output where the store tool reads it", "run our own look at the pixels". `middleware` in the config is where
that logic goes, so it runs whoever calls zdymak and from wherever, not only from the one script that remembered to.

```js
// zdymak.config.mjs
export default {
  // …
  middleware: [
    // an object limits an entry to the commands it names
    {
      name: 'verify-captures',
      commands: ['capture', 'screenshots'],
      async run(ctx, next) {
        const result = await next();                       // the command itself
        for (const file of ctx.changedFiles(['.png'])) {   // what THIS run wrote under ctx.outDir
          if (await looksWrong(file)) ctx.fail(`${file} failed our own check`);
        }
        return result;                                      // returning nothing keeps the command's own result
      },
    },
    // a bare function runs for every wrapped command
    async (ctx, next) => { ctx.log(`${ctx.command} starting`); return next(); },
  ],
};
```

The first entry is outermost. Before `await next()` you may refuse; after it you may inspect what the command made.
`ctx.fail(reason)` stops the run, prints `refused by middleware 'verify-captures': …` and exits 1. An entry that never
calls `next()` skips the command, and says so. `ctx` carries `command`, `flags`, `args` and `argv`, the raw `config`
(read straight from the file, so a config that cannot render yet can still carry a check), `configPath`, `outDir` (the
folder the command writes to: `--out`, else `shots` for `capture`, else the config's `out`), `changedFiles(exts)` (files
under `outDir` written during this run), `cwd`, `env` and `version`.

It wraps `build`, `video`, `reel`, `screenshots`, `capture` and `check`; not `specs` or help. A malformed entry is an
error when the config loads. Middleware runs with the full power of the file it lives in, so it is not a sandbox. The same
`middleware` key, with the same semantics, is in [vydanne](https://github.com/Lonli-Lokli/vydanne), so a check written for
one reads the same in the other.

### `zdymak check` — may a store show this shot?

```sh
zdymak check shots/                    # files and folders, searched recursively
zdymak check shots/fr-FR --language fr # the set's language, when the shots carry no device facts
zdymak check shots/phone --screen phone # the device's screen, when the facts do not name it
zdymak check a.png b.png --json
```

The checker every `capture` runs on each shot it takes, as a command of its own for a folder of finished shots, a CI
job or a release gate. It refuses, naming the shot and the reason:

| rule | refuses | read from |
|---|---|---|
| `blank` | a screen that drew nothing: under 400 distinct colours and over 95% one colour | the picture |
| `launch` | the launch screen in place of the scene: under 4% of the screen changed since the frame just after launch | the device, at capture |
| `dialog` | "isn't responding", "System UI isn't responding", a crash dialog, a permission prompt, an iOS alert | the focused window (Android), the picture's words |
| `keyboard` | the on-screen keyboard | the input method (Android), a keyboard row of letters in the lower half |
| `wrong-app` | the home screen or another app in front | the focused window (Android), the app not running (iOS), home screen labels |
| `status-bar` | a status bar not in demo mode: the real clock, a battery not full | demo mode allowed (Android), the simulator's override (iOS), the clock and battery in the status bar's strip (its inset where the facts carry it, else the top 6%) |
| `language` | the device or app in another language than the set's | the app's locale (Android), the script of the picture's words, English words on a non-English Latin set |
| `motion` | a shot taken while the screen was still changing: over 1% of it changed in the second after the shot, or over the scene's own allowance (`--motion`) | the device, at capture |
| `letterbox` | the app drawn at phone size inside a tablet or Chromebook window: bars of one colour on two opposite sides, each over 5% of the side, leaving a phone-shaped box (long side 1.6 times the short) and, where the shot's density is known, narrower than a phone (under 480 dp); asked only on a screen the system letterboxes on (see below) | the picture, on the device's screen |
| `duplicate` | two scenes of one set that are the same picture: under 1% of the sampled pixels differ, in one folder at one size and one posture (the one the shot's facts name, so a flip's open and half-open shots of a still screen are both kept); the later shot is refused, naming the earlier | the set |
| `unreadable` | a file that is not a PNG this tool can decode | the picture |

What the device says is read at capture time and kept beside the shot in `.zdymak-check/<name>.json` (a hidden folder
that `check` and uploaders do not walk), so checking the folder later still knows it; a shot without those facts gets a
note, not a refusal. The picture's words are read with Apple's Vision on macOS (`src/ocr.swift`, compiled once into the
temporary folder); elsewhere, or with `--no-text` or `ZDYMAK_NO_OCR=1`, the word rules are skipped with a note. Vision
does not read Devanagari, so a set in Hindi gets no language verdict from the picture. `--time` names the pinned clock
(9:41). The clock and battery are read only inside the status bar: on Android the capture keeps the bar's inset
(`statusInset`, in pixels, from the insets `dumpsys window` prints), so a timer or a score the app draws just under
the bar is the app's; where no inset is known (iOS, older facts) the top 6% of the picture stands in for the bar.

The letterbox rule is asked only where the system can letterbox an app: an iPad, an Android tablet, a Chromebook or
desktop window and a folding phone's inner screen. The capture records the device's screen in its facts as `screen`:
`large` for an iPad simulator, a folding iPhone's inner screen and an Android screen at least 600 dp across its
smallest side (`LARGE_SCREEN_DP`), `phone` for any other iPhone or Android screen, where the system never draws an
app in a smaller box and an app's own plain margins on a phone turned on its side would read as bars. A shot whose facts
do not name a screen is judged by the picture's shape alone, as before; `--screen phone|large` names it.

The shape alone takes a layout's reading column on its own plain ground for a phone-sized app: a 560 dp column in a
1600x900 dp Chromebook window is 1.61 tall. Where the facts carry the density (`density`, Android's `wm density`,
recorded since this rule; older facts give it through `smallestWidthDp`), the box must also be under 480 dp wide
(`PHONE_SHORT_DP`), since Android's window size classes put a phone held sideways at Compact height, under 480 dp: a
box that wide or wider is the layout's column, not an app the system boxed. An iOS shot's facts carry no density, so
an iPad's shot is still judged by the shape.

It exits 1 on any refusal; `capture` fails its run after the last state with every refusal listed. `--force`
reports without failing. `--json` prints `{ file, refusals, notes, colours, dominant, blank }` per file. The checker is
exported as `checkShot`, `factRefusals` and `textRefusals`; the blank measurement as `captureBlankness`, with the
thresholds `BLANK_COLOURS` and `BLANK_DOMINANCE`.

A scene that moves by design (a clock, a falling piece, a looping animation) is given its own allowance with
`capture --motion <state>=<share>,…` (a bare share is the default for every scene, `0.01` unless set). The motion,
the letterbox and the duplicate thresholds are exported as `MOTION_STILL`, `LETTERBOX_BAR`, `LETTERBOX_BOX`,
`PHONE_SHORT_DP` and `DUPLICATE_LOOK`, the set check as `checkSet` and the bar finder as `letterboxOf`. The test
fixtures in `scripts/fixtures/bad-shots` hold one known-bad shot per rule, each refused for its own rule
(`node scripts/make-bad-shots.mjs` draws them again).

How the motion, duplicate and letterbox numbers were measured: on a real 80-shot store run on iOS and Android,
2026-11-10 (16 store targets, phones, folds, flips, tablets, a Chromebook window, iPads, 5 scenes each), read from
the facts beside each capture and from the captures and finished shots themselves. Motion and duplicate are one
measure (the share of every 4th pixel, every 4th row, that moved by more than 32 on a channel):

| Measured | Value | Where |
|---|---|---|
| a still scene, a second after its shot (`motion`) | 0 in 79 shots, at most 0.0000028 (one sampled pixel) | a folding iPhone half open, its home screen |
| the nearest two different scenes of one set, captures | 0.292 | a folding iPhone half open as a laptop |
| the same, finished shots (shared frame and caption ground) | 0.096 | a book fold open |
| the duplicate fixtures; the nearest two other fixtures | 0; 0.192 | `scripts/fixtures/bad-shots` |
| the motion fixture; the still fixtures (stated in their facts) | 0.12; 0.004 | `scripts/fixtures` |

- **`MOTION_STILL` 0.01**, kept: thousands of times over the still scenes, twelve times under the moving fixture
  (the run had no moving scene), so a change over a hundredth of the screen in that second is refused.
- **`DUPLICATE_LOOK` 0.01**, raised from 0.005: about ten times under the nearest finished pair, and equal to
  `MOTION_STILL`, so a screen the motion rule calls still is the same picture to the duplicate rule.
- **The shot's own shape is no longer asked** (it was: a shot 1.5 times as long as wide had no letterbox). The device's
  screen and the box's width in dp do its work, and it let a phone-sized app on a 16:10 tablet held upright through.
  On all 160 pictures `letterboxOf` gives the same verdict with that test and without it, with the density and without.

Each margin is a judgement, not a measurement: the run bounds a threshold from one side or both, and the number sits
well inside.

On Android a state capture now force-stops the app before each state, as iOS terminates it, so each state starts cold
and is compared with its own launch frame.

<br>

### `zdymak compare` — is this the picture you approved?

```sh
zdymak compare shots/en --target ios-13              # each shot against references/ios-13/<scene>.png
zdymak compare shots/ar --target ios-13 --language ar
zdymak approve references/review <id>…               # or --all; reject the same way
zdymak compare --measure run-1/ run-2/               # the noise between two captures, as TSV
```

One reference per store target and scene, in the source language only (`sourceLocale`, English by default), kept in
`references/<target>/<scene>.png` with `approvals.json` recording each approval. A source-language shot is compared with
its reference **by pixels**: the share of pixels that differ at all. A shot in another language is compared with the
source-language reference **by layout**: both are reduced to cells of `LAYOUT_CELL` (16) pixels, every cell a line of
text touches in either picture (read with the text reader, so captions too) is left out, and a cell counts as moved when
its mean colour shifts by more than `LAYOUT_TOLERANCE` (32) on a channel. A right-to-left language (`RTL_LANGUAGES`:
Arabic, Hebrew, Persian, Urdu and others) is compared with the reference mirrored.

The thresholds live in the config and have **no default**:

```js
compare: { references: 'references', pixel: 0.002, layout: 0.03 }   // example values only
```

Set each above the noise you measure between two captures of one build: capture the same set twice and run
`zdymak compare --measure first/ second/` (add `--language` for a translated set, `--mirror` to measure a right-to-left
set against the source one). Write down the numbers and how they were measured beside the thresholds. A store target
can set its own pair, for a device whose noise differs from the rest:

```js
compare: { pixel: 0, layout: 0, targets: { 'play-tablet': { pixel: 0.00003, layout: 0 } } }
```

**Measured, 2026-11-03.** One app's five scenes, captured twice from one build, compared with `--measure`:

| Device | Pair | Pixel noise (max of 5) | Layout noise (max of 5) |
|---|---|---|---|
| iPad Pro 13-inch (M5) simulator | English twice | 0 | 0 |
| iPad Pro 13-inch (M5) simulator | Arabic twice | 0 | 0 |
| Android API 36 emulator, store set at 1080x1920, motion running (first measure) | English twice | 0.4070 | 0.0972 |
| Android API 36 emulator, 10-inch tablet, capture made still | English twice | 0.0000286 | 0 |
| iPad simulator, for scale | English against Arabic mirrored (a real translation) | 0.5798 | 0.5086 |

The simulator repeats a picture exactly, so its thresholds are 0: every measured pair passes (a share equal to its
threshold passes) and any changed pixel or moved cell waits for review. The emulator's first measure did not repeat:
its two runs caught the app's moving parts at different frames and a bottom panel some 16 pixels apart, a capture that
had not come to rest, and thresholds set above it (0.41 and 0.10) would have let a large change through unseen. With
the motion stopped in the capture build and the insets settled, five scenes captured twice differ by 0.0000146 to
0.0000286 of their pixels and by no layout cell at all, so the emulator's thresholds are the measured maximum rounded
up (`pixel: 0.00003`, `layout: 0`). Measure each emulator target you set this way; a target not measured yet keeps the
strict default.

`compare` records every shot it passes, by its content's sha256, in `approvals.json` under `passed` (a shot it sends to
review loses its pass). An uploader can then refuse any file that is not an approved reference, an approved translated
shot or a pass: `isCleared(readApprovals(refs), sha256(file))`.

A shot beyond its threshold, a new source-language scene with no reference, or a shot of another size goes to review:
`references/review/` (or `--review <dir>`) receives the approved shot, the new one and the difference (changed pixels,
or moved cells with the masked text hatched) for each, `review.json`, and `index.html`, one self-contained page you can
send to a phone. Its Approve and Reject buttons gather the answers into the `zdymak approve` and `zdymak reject` lines
to paste back. One folder gathers every `compare` call into it, one per store target: an item stays until it is
answered, its shot passes, or its new shot leaves the folder, and a newer shot of the same target, language and scene
replaces it. An approved source-language shot becomes the reference; an approved translated shot is remembered by its
content so the same picture is not asked about again. A translated shot whose scene has no reference yet is refused
until the source-language one is approved. `compare` exits 1 while anything waits.

## Programmatic use

```js
import { buildVideo, loadConfig, registerFonts, videoTarget } from 'zdymak';

const cfg = await loadConfig('zdymak.config.mjs');
registerFonts(cfg.brand.fontPaths);
await buildVideo({ scenes: cfg.scenes, spec: videoTarget('appstore-preview'), brand: cfg.brand, outFile: 'out.mp4' });
```

<br>

## TypeScript

Types ship with the package (`types/index.d.ts`) — nothing to install, and **your project doesn't need
TypeScript**. Wrap the config in `defineConfig` and any modern editor type-checks and autocompletes it,
including the target ids, the `move` / `captionAnchor` unions and every theme option:

```js
// zdymak.config.mjs
import { defineConfig } from 'zdymak';

export default defineConfig({
  brand: { name: 'Your App', tagline: 'Your tagline.' },
  scenes: [{ id: 'welcome', title: 'Your tagline.', move: 'pushInSlow' }],
  devices: { android: { screenshots: [{ target: 'play-phone' }, { target: 'play-feature-graphic' }] } },
});
```

Prefer no import? A JSDoc annotation gets you the same thing:

```js
/** @type {import('zdymak').Config} */
export default { /* … */ };
```

The programmatic API is typed too (`loadConfig` returns a `ResolvedConfig` with absolute paths). Two
guards keep the types honest: `npm run check:types` type-checks `types/types.test-d.ts` — which asserts
that bad configs are *rejected* — and fails if any config field, theme option or store target isn't
declared in the `.d.ts`. Both run on `prepublishOnly`.

<br>

## Troubleshooting

- **`ffmpeg failed to start`** — install it (`brew install ffmpeg`) or set `$FFMPEG`.
- **Captions look like a fallback font** — pass `brand.fontPaths` to your own TTF; on Linux install a
  system sans (DejaVu).
- **Duration warning** — the tool warns if a video falls outside a store's min/max; adjust `sceneDur` or
  the number of scenes.
- **`Truncating packet …` line** — harmless ffmpeg notice from the raw-frame pipe; the output is correct.

<br>

## Roadmap

- [x] Video engine — three styles (full-bleed, device-framed, premium), App Store + Play + social targets.
- [x] **Multi-device screenshots** — iPhone / iPad / Mac / Watch, no-alpha PNG, modular `devices` config.
- [x] **Device-framed stills** — inferred per target (iPhone/iPad/Android/Watch bezel, Mac window), caption
      on top, `contain`-fit windows; all overridable via `stillTheme` / per-shot `theme`.
- [x] **Music bed** — `{ path, offset, fadeIn, fadeOut, volume }` across every video.
- [x] Automated publishing — npm trusted publishing (OIDC), see `RELEASING.md`.
- [x] **TypeScript definitions** — `defineConfig` + a typed `Config`/`ResolvedConfig`, drift-guarded.
- [x] Play feature graphic (1024×500) + the `play-wear` (1:1) slot.
- [x] **Capture: Playwright (web)** driver — URL states, device descriptors, deterministic shots
      (adb / iOS-sim snapshot already shipped).
- [x] **Per-locale caption sets** — one screenshot set per store locale, reported fallbacks.
- [x] **iOS 27 App Store assets** — the iPhone Duo slot (four sizes, a plain Duo frame), the product page
      header / search results / universal graphics around Apple's art safe areas, and the header and
      search videos as measured `reel` destinations.
- [x] **The closed iPhone Duo's status column** — `statusBar: 'column'`, measured on the iOS 27.1 simulator.
- [x] **The half-open iPhone Duo in 3D**: a scene's `fold: 'laptop' | 'book'`, around the real capture.

See **SKILL.md** if you drive this with Claude Code.

MIT.
