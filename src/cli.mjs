/**
 * zdymak CLI.
 *
 *   zdymak build       [--config <path>] [--out <dir>] [--locale <ids>]  # EVERYTHING: videos + screenshots
 *   zdymak video       [--config <path>] [--target <ids>] [--out <dir>]
 *   zdymak screenshots [--config <path>] [--out <dir>] [--locale <ids>]  # per-device store screenshots
 *   zdymak specs                                          # print the store spec matrix
 *   zdymak capture --platform ios|android --name <screen> [--record] [--out <dir>]
 *   zdymak check   <png|dir>… [--language <tag>] [--screen phone|large] [--json] [--force]   # may a store show each shot?
 *   zdymak help
 */
import path from 'node:path';
import fs from 'node:fs';
import { registerFonts } from './fonts.mjs';
import { setCaptionLocale } from './canvas.mjs';
import { loadConfig, musicForTarget } from './config.mjs';
import { buildVideo } from './video.mjs';
import { buildReel } from './reel.mjs';
import { buildPremium } from './premium.mjs';
import { buildMontage } from './montage.mjs';
import { buildDeviceScreenshots, localizeScenes, localizeBrand, untranslatedScenes, localesFor } from './screenshots.mjs';
import { VIDEO_TARGETS, IMAGE_TARGETS, videoTarget } from './specs.mjs';
import { runCapture } from './capture/index.mjs';
import { resolveVideo, resolveReel, paletteAt } from './destinations.mjs';
import { validateVideo, validateImage } from './validate.mjs';
import { checkSet, checkShot } from './checker.mjs';
import { compareShots, recordPasses, thresholdsOf } from './compare.mjs';
import { measurePairs } from './noise.mjs';
import { decide, writeReview } from './review.mjs';
import { normalizeMiddleware, runMiddleware } from './middleware.mjs';
import { pathToFileURL } from 'node:url';

function parseFlags(argv) {
  const flags = {};
  const rest = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const next = argv[i + 1];
      // Boolean flag when followed by nothing or another --flag (e.g. `--build --project …`); else it
      // takes the next token as its value. Single-dash values like `-marketingScreen` ARE values.
      if (next === undefined || next.startsWith('--')) flags[a.slice(2)] = true;
      else flags[a.slice(2)] = argv[++i];
    } else {
      rest.push(a);
    }
  }
  return { flags, rest };
}

const DEFAULT_CONFIG = 'zdymak.config.mjs';

async function open(flags) {
  const cfg = await loadConfig(flags.config || DEFAULT_CONFIG);
  registerFonts(cfg.brand.fontPaths);
  setCaptionLocale(cfg.sourceLocale);
  const outDir = flags.out ? path.resolve(flags.out) : cfg.out;
  // --clean wipes the output folder first, so a run can't leave stale assets from a removed target/scene
  // behind (every screenshot/video in the folder is then freshly produced by THIS run).
  if (flags.clean && fs.existsSync(outDir)) {
    fs.rmSync(outDir, { recursive: true, force: true });
    console.log(`🧹 cleaned ${path.relative(process.cwd(), outDir) || outDir}`);
  }
  return { cfg, outDir };
}

/** Warn when the audio expectation and the config disagree: a video/reel that should carry a music score
 *  has none (Apple recommends a single score for continuity), or `music` is set where nothing consumes it. */
function warnAudio({ videoCount, hasMusic, label, silentByDesign }) {
  // Never nag about a Play promo: our own guidance is to keep it silent unless the track is cleared,
  // because a ContentID claim can force ads onto a listing video, which Play forbids.
  if (silentByDesign) return;
  if (videoCount > 0 && !hasMusic) {
    console.warn(`⚠︎ audio: ${label} ${videoCount === 1 ? 'plays' : 'play'} SILENT — no music. Apple recommends a single music score for continuity; set \`music.path\`.`);
  }
  if (videoCount === 0 && hasMusic) {
    console.warn('⚠︎ audio: `music.path` is set but this run builds no video/reel — the audio is ignored (screenshots have no sound).');
  }
}

/**
 * Build one video. `entry` is either the `{ target }` shorthand or the split
 * `{ destination, preset, transitions, effects }` form — DESTINATION decides what's accepted, PRESET
 * decides how it looks, and a `transitions`/`effects` list lets the caller supply its own vocabulary
 * instead of the preset's defaults.
 */
async function buildVideoTarget({ entry, scenes, brand, cfg, outFile, size, theme, flags }) {
  const r = resolveVideo(entry);
  const base = r.destination;
  const useSize = size || r.size;
  const spec = useSize ? { ...base, w: useSize[0], h: useSize[1] } : base;
  const build = r.engine === 'reel' ? buildReel : r.engine === 'premium' ? buildPremium : buildVideo;
  const id = r.id;
  // A caller-supplied palette overrides the per-scene default for scenes that don't name their own.
  if (r.transitions || r.effects) {
    scenes = scenes.map((sc, i) => ({
      ...sc,
      cut: sc.cut ?? paletteAt(r.transitions, i, undefined),
      effect: sc.effect ?? paletteAt(r.effects, i, undefined),
    }));
  }
  const tag = r.preset !== 'full-bleed' ? `, ${r.preset}` : '';
  // Per-target audio: a target may be silenced or given a different bed (e.g. Play/YouTube vs Apple).
  const music = musicForTarget(cfg.music, id);
  const audioTag = music ? ', ♪' : cfg.music ? ', muted' : '';
  process.stdout.write(`  • ${id} (${spec.w}×${spec.h}${tag}${audioTag}) … `);
  const { totalDur, warnings } = await build({
    scenes, spec, brand, outFile,
    sceneDur: cfg.sceneDur, xfade: cfg.xfade, timing: cfg.timing,
    theme: theme ?? cfg.theme, music,
  });
  console.log(`${totalDur.toFixed(1)}s → ${path.relative(process.cwd(), outFile)}`);
  for (const w of warnings) console.warn(`    ⚠︎ ${w}`);
  // Measure the artefact, don't trust the intent: a renderer or encoder bug is caught here.
  validateVideo({ file: outFile, destination: base, size: useSize, force: !!flags?.force });
}

async function cmdVideo(flags) {
  const { cfg, outDir } = await open(flags);
  const targets = flags.target ? flags.target.split(',').map((s) => s.trim()) : cfg.targets;
  console.log(`zdymak video • ${cfg.scenes.length} scenes → ${targets.map((t) => resolveVideo(t).id).join(', ')}`);
  for (const id of targets) {
    await buildVideoTarget({ entry: id, scenes: cfg.scenes, brand: cfg.brand, cfg, outFile: path.join(outDir, `${resolveVideo(id).id}.mp4`) });
  }
  warnAudio({ videoCount: targets.length, hasMusic: !!cfg.music, label: 'videos' });
  console.log('Done.');
}

async function cmdReel(flags) {
  const { cfg, outDir } = await open(flags);
  // `cfg.reel` is normalised to an ARRAY by loadConfig — one config can carry several cuts of the
  // same footage (App Preview with score, Play promo silent, a framed social reel).
  const all = (cfg.reel || []).filter((r) => r?.segments?.length);
  if (!all.length) {
    console.warn('No `reel.segments` in the config — nothing to build. (See README: live-footage reel.)');
    return;
  }
  // `--only a,b` picks entries by `name`. An unknown name is an ERROR, not a silent no-op: a typo
  // would otherwise look like a successful run that quietly built nothing.
  const nameOf = (r, i) => r.name || (all.length > 1 ? `reel-${i + 1}` : 'reel');
  let selected = all;
  if (flags.only) {
    const want = flags.only.split(',').map((s) => s.trim());
    const known = all.map(nameOf);
    const missing = want.filter((n) => !known.includes(n));
    if (missing.length) {
      throw new Error(`--only: no reel named ${missing.join(', ')}. Known: ${known.join(', ')}`);
    }
    selected = all.filter((r, i) => want.includes(nameOf(r, i)));
  }
  fs.mkdirSync(outDir, { recursive: true });
  for (const [i, reel] of all.entries()) {
    if (!selected.includes(reel)) continue;
    // The destination is decided by the CONFIG's name, not by `--name`, which only renames the file.
    const { destId, destination, spec, theme } = resolveReel(reel, nameOf(reel, i));
    const { w, h } = spec;
    // `--name` still renames a lone reel; with several, each carries its own `name` and the flag
    // would silently make them overwrite one another.
    const base = flags.name && selected.length === 1 ? flags.name : nameOf(reel, i);
    const outFile = path.join(outDir, `${base}.mp4`);
    const to = destId ? ` (${destId})` : '';
    console.log(`zdymak reel • ${base}${to}: ${reel.segments.length} segment(s) → ${w}×${h} @${spec.fps}${reel.music ? ', ♪' : ''}`);
    const { totalDur } = await buildMontage({
      segments: reel.segments, brand: cfg.brand, theme, spec, // reel theme (light default), NOT cfg.theme
      music: reel.music, sceneDur: reel.sceneDur, bpm: reel.bpm, beatsPerCut: reel.beatsPerCut,
      transition: reel.transition, xfadeDur: reel.xfadeDur, outFile,
    });
    console.log(`  ✓ ${totalDur.toFixed(1)}s → ${path.relative(process.cwd(), outFile)}`);
    // Measured against the destination it answers to, like every `video` target — size (or range),
    // duration window, frame rate, file cap. A reel that answers to none is not measured.
    if (destination) {
      validateVideo({ file: outFile, destination, size: reel.size, force: !!flags.force });
    }
    if (destination?.muted === 'always' && reel.music) {
      console.warn(`⚠︎ audio: ${destId} always plays muted — the music in the ${base} reel is never heard there.`);
    }
    // A creative asset must "work silently first" (Apple), so a silent one is the design, not an omission.
    warnAudio({ videoCount: 1, hasMusic: !!reel.music, label: `the ${base} reel`, silentByDesign: !!destination?.muted });
  }
  console.log('Done.');
}

/**
 * Per-locale screenshot sets → `<out>/<locale>/<target>/…`, leaving the base (source-language) set where
 * it already is. Screenshots only: stores take localized stills far more often than localized previews,
 * and re-encoding every video per locale costs minutes each.
 */
async function buildLocalizedScreenshots({ cfg, outDir, flags }) {
  for (const locale of localesFor(cfg, flags)) {
    const table = cfg.captions[locale];
    setCaptionLocale(locale);
    console.log(`zdymak • ${locale} screenshots`);
    const fellBack = new Set();
    for (const device of cfg.devices) {
      if (!device.screenshots.length) continue;
      // Captures for THIS locale when `capturesDir` carries a `{locale}` token; otherwise the same
      // source-language captures every locale has always used.
      const scenes = device.scenesFor(locale);
      untranslatedScenes(scenes, table).forEach((id) => fellBack.add(id));
      const written = await buildDeviceScreenshots({
        device: { ...device, scenes: localizeScenes(scenes, table) },
        brand: localizeBrand(cfg.brand, table),
        theme: device.theme ?? cfg.stillTheme ?? cfg.theme,
        outDir: path.join(outDir, locale),
        force: !!flags.force,
      });
      // A per-locale captures dir that is simply MISSING would otherwise write nothing and say
      // "skipped", which reads like a device this app does not ship rather than a gap in the run.
      const miss = !written.length && device.perLocaleCaptures
        ? ` — NO ${locale} CAPTURES (expected ${path.dirname(scenes[0]?.image ?? '')})`
        : (written.length ? '' : ' — no captures found, skipped');
      console.log(`  • ${device.name}: ${written.length}${miss}`);
    }
    if (fellBack.size) {
      console.log(`    ↳ ${fellBack.size} scene(s) kept the base caption (no ${locale} translation): ${[...fellBack].join(', ')}`);
    }
  }
  setCaptionLocale(cfg.sourceLocale);
}

async function cmdScreenshots(flags) {
  const { cfg, outDir } = await open(flags);
  if (!cfg.devices.length) {
    console.warn('No `devices` in the config — nothing to screenshot. (See README: devices map.)');
    return;
  }
  console.log(`zdymak screenshots • ${cfg.devices.length} device group(s)`);
  for (const device of cfg.devices) {
    const written = await buildDeviceScreenshots({ device, brand: cfg.brand, theme: device.theme ?? cfg.stillTheme ?? cfg.theme, outDir, force: !!flags.force });
    console.log(`  • ${device.name}: ${written.length} shot(s)${written[0] ? ` (${written[0].W}×${written[0].H}…)` : ' — no captures found, skipped'}`);
  }
  await buildLocalizedScreenshots({ cfg, outDir, flags });
  warnAudio({ videoCount: 0, hasMusic: !!cfg.music, label: 'screenshots' });
  console.log('Done.');
}

async function cmdBuild(flags) {
  const { cfg, outDir } = await open(flags);
  // 1) shared (phone) video targets from the top-level scenes
  if (cfg.targets.length && cfg.scenes.length) {
    console.log('zdymak build • videos');
    for (const id of cfg.targets) {
      await buildVideoTarget({ entry: id, scenes: cfg.scenes, brand: cfg.brand, cfg, outFile: path.join(outDir, `${resolveVideo(id).id}.mp4`), flags });
    }
  }
  // 2) per-device videos + screenshots
  let deviceVideos = 0;
  for (const device of cfg.devices) {
    // A device the app doesn't ship (or hasn't captured yet) skips cleanly — same contract as its
    // screenshots. Without this, one uncaptured device aborts the whole build for every other one.
    // LAYOUT scenes are excluded here, not merely tolerated: a device cluster is a screenshot idea, and
    // it carries no single `image` for a video frame to animate. (Passing that null to existsSync is also
    // a Node deprecation warning today and a throw later.)
    const captured = device.scenes.filter((s) => !s.layout && s.image && fs.existsSync(s.image));
    if (device.videos.length) {
      if (!captured.length) {
        console.log(`  • ${device.name} videos: skipped — no captures found`);
      } else {
        console.log(`zdymak build • ${device.name} videos`);
        for (const v of device.videos) {
          const vid = resolveVideo(v);
          await buildVideoTarget({ entry: v, scenes: captured, brand: cfg.brand, cfg, size: v.size, theme: v.theme ?? device.theme, outFile: path.join(outDir, `${device.name}-${vid.id}.mp4`), flags });
          deviceVideos++;
        }
      }
    }
    if (device.screenshots.length) {
      const written = await buildDeviceScreenshots({ device, brand: cfg.brand, theme: device.theme ?? cfg.stillTheme ?? cfg.theme, outDir, force: !!flags.force });
      console.log(`  • ${device.name} screenshots: ${written.length}${written.length ? '' : ' — no captures found, skipped'}`);
    }
  }
  // 3) localized screenshot sets (base set already written above)
  await buildLocalizedScreenshots({ cfg, outDir, flags });

  const videoCount = (cfg.targets.length && cfg.scenes.length ? cfg.targets.length : 0) + deviceVideos;
  warnAudio({ videoCount, hasMusic: !!cfg.music, label: 'videos' });
  console.log('Done.');
}

/** PNGs from a mix of files and folders (folders are searched recursively). */
function pngsIn(paths) {
  const out = [];
  const walk = (p) => {
    const st = fs.statSync(p);
    if (st.isDirectory()) {
      for (const name of fs.readdirSync(p).sort()) if (name !== 'node_modules' && !name.startsWith('.')) walk(path.join(p, name));
    } else if (p.toLowerCase().endsWith('.png')) {
      out.push(p);
    }
  };
  for (const p of paths) {
    if (!fs.existsSync(p)) throw new Error(`check: no such file or folder: ${p}`);
    walk(p);
  }
  return out;
}

/**
 * `zdymak check <png|dir>…` — may a store show each shot? The checker every capture runs (checker.mjs): blank, the
 * launch screen, a system dialog, the on-screen keyboard, the wrong app or the home screen, a status bar not in demo
 * mode, another language than the set's, letterbox bars, a screen still moving after the shot (from the facts kept at
 * capture), and two scenes of one folder at one size that are the same picture. What the device said at capture time is read from the facts kept beside each
 * shot; the picture is read again here. `--language <tag>` names the set's language when no facts carry it, `--screen`
 * the device's screen (`phone` skips the letterbox check, which a phone never needs), `--time` the pinned clock (9:41),
 * `--no-text` skips reading the picture's words. Exits 1 on any refusal; `--force` reports
 * but exits 0.
 */
async function cmdCheck(flags, rest) {
  const files = pngsIn(rest);
  if (!files.length) throw new Error('check: pass PNG files or folders, e.g. zdymak check shots/');
  const results = [];
  for (const file of files) {
    results.push(await checkShot(file, {
      language: flags.language,
      time: flags.time,
      screen: flags.screen,
      text: flags['no-text'] === undefined,
    }));
  }
  await checkSet(results);
  const bad = results.filter((r) => r.refusals.length);
  if (flags.json) {
    console.log(JSON.stringify(results, null, 2));
  } else {
    console.log(`zdymak check • ${results.length} shot(s)`);
    for (const r of results) {
      const rel = path.relative(process.cwd(), r.file) || r.file;
      if (!r.refusals.length) console.log(`  ✓ ${rel}`);
      for (const x of r.refusals) console.log(`  ✗ ${rel}  ${x.rule.toUpperCase()} — ${x.reason}`);
      for (const n of r.notes) console.log(`    · ${n}`);
    }
  }
  if (bad.length && !flags.force) process.exitCode = 1;
  else if (bad.length) console.warn(`⚠︎ ${bad.length} shot(s) failed the check; --force reports them without failing`);
}

/** The config read raw (compare works without scenes): `{ raw, dir }`, raw null when there is no config. */
async function rawConfig(flags) {
  const configPath = path.resolve(flags.config || DEFAULT_CONFIG);
  if (configPath.endsWith('.json') || !fs.existsSync(configPath)) return { raw: null, dir: process.cwd() };
  const mod = await import(pathToFileURL(configPath).href);
  return { raw: mod.default ?? mod.config ?? mod, dir: path.dirname(configPath) };
}

/**
 * `zdymak compare <png|dir>… --target <id>` — is each shot the picture already approved for that store target? A
 * source-language shot against its reference by pixels, a translated one against the source-language reference by
 * layout, text masked and mirrored for a right-to-left language, each against the config's `compare.pixel` and
 * `compare.layout`. What needs the owner is added to a review folder (`--review`, default `<references>/review`),
 * beside what earlier calls left waiting there, with a page for the phone; exits 1 while anything waits. `--measure <first> <second>` prints the pixel and layout
 * noise between two captures as TSV instead (`--mirror` mirrors the first).
 */
async function cmdCompare(flags, rest) {
  const { raw, dir } = await rawConfig(flags);
  const textOf = flags['no-text'] ? () => [] : undefined;
  if (flags.measure) {
    const [first, second] = [flags.measure, rest[0]];
    if (!first || !second) throw new Error('compare --measure: pass two captures, e.g. zdymak compare --measure run-1/ run-2/');
    const rows = await measurePairs(first, second, { language: flags.language, mirror: !!flags.mirror, textOf });
    console.log('scene\tpixel\tlayout\tsize');
    for (const r of rows) console.log([r.scene, r.pixel ?? '', r.layout ?? '', r.size ? r.size.join('/') : ''].join('\t'));
    return;
  }
  const cfg = raw?.compare || {};
  const refs = path.resolve(flags.references ? process.cwd() : dir, flags.references || cfg.references || 'references');
  const fromFlags = { ...(flags.pixel !== undefined && { pixel: Number(flags.pixel) }), ...(flags.layout !== undefined && { layout: Number(flags.layout) }) };
  const thresholds = { ...thresholdsOf(cfg, flags.target), ...fromFlags };
  thresholdsOf(thresholds);
  const files = pngsIn(rest);
  if (!files.length) throw new Error('compare: pass PNG files or folders, e.g. zdymak compare shots/ --target ios-13');
  const items = await compareShots(files, { target: flags.target, refs, thresholds, language: flags.language, sourceLocale: raw?.sourceLocale || 'en', textOf });
  recordPasses(refs, items);
  const waiting = items.filter((i) => i.review);
  const blocked = items.filter((i) => i.blocked);
  for (const i of items) console.log(`  ${i.review ? '?' : i.blocked ? '✗' : '✓'} ${i.target} ${i.language} ${i.scene}: ${i.reason}`);
  if (waiting.length) {
    const page = await writeReview(items, path.resolve(flags.review || path.join(refs, 'review')), { refs });
    console.log(`${waiting.length} shot(s) wait for review: ${page}`);
  }
  if (flags.json) console.log(JSON.stringify(items.map(({ diff, ...i }) => i), null, 2));
  if (waiting.length || blocked.length) process.exitCode = 1;
}

/** `zdymak approve|reject <review dir> <id…>|--all` — answer a review; an approved source-language shot becomes the reference. */
function cmdDecide(verdict, flags, rest) {
  const [dir, ...ids] = rest;
  if (!dir || (!ids.length && !flags.all)) throw new Error(`${verdict}: pass the review folder and the items, e.g. zdymak ${verdict} references/review <id>… (or --all)`);
  for (const it of decide(dir, ids, verdict, { all: !!flags.all })) {
    console.log(`  ${verdict === 'approve' ? '✓' : '✗'} ${it.id}${verdict === 'approve' && it.source ? ' is the reference now' : ''}`);
  }
}

/** How a target's size reads: one size, a list, or a range with the size zdymak writes by default. */
function dimText(s) {
  if (s.range) return `${s.w}×${s.h} (any ${s.range.ratio.join(':')} from ${s.range.min.join('×')} to ${s.range.max.join('×')})`;
  if (s.accepts && !(s.accepts.length === 1 && s.accepts[0][0] === s.w && s.accepts[0][1] === s.h)) {
    return s.accepts.map((a) => a.join('×')).join(' | ');
  }
  return `${s.w}×${s.h}`;
}

function cmdSpecs() {
  const pad = (o) => Math.max(...Object.keys(o).map((k) => k.length)) + 1;
  console.log('\nVIDEO targets (produce an .mp4):');
  const vp = pad(VIDEO_TARGETS);
  for (const [id, s] of Object.entries(VIDEO_TARGETS)) {
    const dur = s.minSec ? `${s.minSec}–${s.maxSec}s` : 'any length';
    const fps = s.fpsAllowed ? s.fpsAllowed.join('|') : s.fps;
    const via = s.reelOnly ? '  [zdymak reel]' : '';
    console.log(`  ${id.padEnd(vp)} ${dimText(s)} @${fps}  H.264 ${s.profile}@${s.level}  ${dur}${via}  — ${s.store}`);
  }
  console.log('\nIMAGE targets (store screenshots — `zdymak screenshots` / `build`):');
  const ip = pad(IMAGE_TARGETS);
  for (const [id, s] of Object.entries(IMAGE_TARGETS)) {
    console.log(`  ${id.padEnd(ip)} ${dimText(s)}${s.alpha === false ? '  (no alpha)' : ''}  — ${s.store}`);
  }
  console.log('');
}

function cmdHelp() {
  console.log(`zdymak — premium App Store, Google Play & social videos + screenshots, from your captures

Usage:
  zdymak build       [--config <path>] [--out <dir>] [--clean] [--locale <ids>] [--force]  # everything
  zdymak video       [--config <path>] [--target <ids>] [--out <dir>] [--clean]
  zdymak reel        [--config <path>] [--out <dir>] [--clean] [--only <names>] [--name <n>]
                  # LIVE-FOOTAGE montage from clips/images. "reel" may be an ARRAY — every entry
                  # is built (App Preview + Play promo from one config); --only picks by name.
  zdymak screenshots [--config <path>] [--out <dir>] [--clean] [--locale <ids>]
  zdymak check    <png|dir>… [--language <tag>] [--screen phone|large] [--time 9:41] [--no-text] [--json] [--force]
                  # is there a screen in each capture? The measurement build/screenshots apply to their input (a
                  # capture with under 400 distinct colours AND over 95% one colour drew nothing), as a command
                  # of its own for CI, release gates and device tests. Exits 1 on a blank or unreadable file.
  zdymak compare  <png|dir>… --target <id> [--language <tag>] [--references <dir>] [--review <dir>] [--pixel <share>] [--layout <share>] [--json]
                  # each shot against the approved reference for its store target: the source language by pixels,
                  # other languages by layout with text masked (right-to-left against the reference mirrored).
                  # Thresholds from the config's compare.pixel / compare.layout. Exits 1 while a shot waits for review.
  zdymak compare  --measure <first> <second> [--language <tag>] [--mirror]   # pixel + layout noise, TSV
  zdymak approve  <review dir> <id…>|--all    # an approved source-language shot becomes the reference
  zdymak reject   <review dir> <id…>|--all
  zdymak specs
  zdymak capture  --platform ios --bundle <id> --arg <handle> --states <a,b,c> [--suffix -light]
                  [--build --project <.xcodeproj> --scheme <name> [--configuration <name>] [--derived-data <dir>] [--app-out <file>]
                   | --app <path.app>] [--device <sim>] [--out <dir>] [--clean] [--keep]
                  [--orientation portrait|landscape-left|landscape-right]
                  [--motion <share>|<state>=<share>,…]   # how much a scene may still move a second after its shot (default 0.01)
                  [--posture closed|closed-turned|closed-turned-right|open|open-upright|half-book|half-laptop [--hinge <deg>]]
                  [--language <tag> [--applelocale <id>]]
                  # full workflow: start the app, drive each screen by a launch handle, snap store-ready PNGs
                  # --language captures the app IN that language (ios: -AppleLanguages launch args, so no
                  # device state is touched; android: cmd locale set-app-locales, API 33+, reset after).
                  # "screenshots --locale" only translates the CAPTION — without this the picture under
                  # it stays in whatever language the device was in. --applelocale overrides the derived
                  # formatting locale (default: the tag with "-" as "_").
                  # --orientation turns the DEVICE (Xcode 27: devicectl, aimed at its udid; Xcode 26 and before:
                  # the Simulator's own menu, on the device's own window — simctl has no such command) and
                  # stands the framebuffer back up, since simctl's ignores rotation. A device that did not
                  # turn is asked once more, then it fails loudly; the usual cause is the app's
                  # Info.plist, and on iPad the key read is UISupportedInterfaceOrientations~ipad.
                  # --posture folds and turns an iPhone Duo simulator (Xcode 27.1+) with the events Device Hub sends
                  # (vendored duoctl helper, compiled on first use) and photographs the screen that is on. A
                  # half-open posture is reached by opening flat and folding back (--hinge, default 110). The shot
                  # must have the posture's shape, so an app that did not turn is an error, not a portrait set.
  zdymak capture  --platform android --component <pkg/act> --arg <extra> --states <a,b,c> [--out <dir>]
                  [--posture closed|half-open|open [--hinge <deg>]] [--orientation portrait|landscape]
                  [--motion <share>|<state>=<share>,…]
                  # --posture folds a foldable EMULATOR (a book fold or a flip) through its console's hinge
                  # sensor and waits for the device state it names (CLOSED, HALF_OPENED, OPENED), read with
                  # cmd device_state (Android 14+); a real phone is refused. --orientation turns the screen with
                  # auto-rotate off, read against the screen's own shape, and a shot of the other shape fails.
                  # Both are put back after the run. A Chromebook window is --size 1920x1080 --density 160.
  zdymak capture  --platform android --record --component <pkg/act> --arg <extra> --states <a,b,c>
                  [--size 1080x1920] [--density 400] [--duration 60] [--trim <s>] [--hold 1.5]
                  [--fps 30] [--bitrate 20000000] [--keep-raw] [--out <dir>]
                  # LIVE FOOTAGE per state: warm-relaunches the app, records, auto-trims the launch
                  # head and holds the final frame. --size relayouts the app to the video spec so
                  # nothing is cropped. Feed the clips to "zdymak reel", or ship one directly.
  zdymak capture  --platform ios|android --name <screen>          # single snapshot of the booted device
                  # android bar: clock from --time, signal shown internet-validated (no "!" badge),
                  # below API 36 wifi hidden by default (API 34 emulators draw it twice), --wifi shows it; from 36 wifi only
  zdymak help

Defaults: --config ${DEFAULT_CONFIG}. Needs ffmpeg on PATH (or $FFMPEG).
--build: iOS builds into Xcode's own DerivedData for the project (one per repo, shared with archives); pin another
folder with --derived-data <dir>. --configuration <name> builds that Xcode configuration (default Debug;
any configuration the scheme defines, such as --configuration Release). Older versions left a .dd build in every output folder: delete those.
--app-out <file> (with --build) writes the built app's path to <file>; --app <path.app> installs that app instead of
building, so a set of captures builds once (the bundle id is read from the app; --bundle, if given, must match).
A simulator this run did not boot is left running; --keep also leaves one it booted.
--clean: wipe the output folder first (capture clears stale PNGs and MOVs, never subfolders) — so the
folder ends up holding ONLY this run's assets, never a stale screenshot from a removed target/scene.
README.md documents the config (brand, scenes, targets, theme, music, devices, middleware); SKILL.md is for agents.
middleware: the config's "middleware" array wraps build, video, reel, screenshots, capture and check — see the README.`);
}

const VERSION = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version;

/** Commands the config's `middleware` wraps: everything that produces or inspects an asset. specs and help do neither. */
const WRAPPED = new Set(['build', 'video', 'reel', 'screenshots', 'capture', 'check']);

/**
 * What middleware is handed. The config is read RAW here, not through loadConfig: `capture` and `check` work with no
 * config at all, and a config that cannot render (no scenes yet) must still be able to carry a gate. `outDir` and
 * `changedFiles()` let an after-hook find what THIS run produced without each command having to report it.
 */
async function middlewareContext(cmd, flags, rest, argv) {
  const configPath = path.resolve(flags.config || DEFAULT_CONFIG);
  let raw = null;
  if (!configPath.endsWith('.json') && fs.existsSync(configPath)) {
    const mod = await import(pathToFileURL(configPath).href);
    raw = mod.default ?? mod.config ?? mod;
  }
  let outDir = null;
  if (cmd !== 'check') {
    if (flags.out) outDir = path.resolve(flags.out);
    else if (cmd === 'capture') outDir = path.resolve('shots');
    else if (raw) outDir = path.resolve(path.dirname(configPath), raw.out || 'store-assets');
  }
  const startedAt = Date.now();
  const changedFiles = (exts = ['.png', '.mp4', '.mov']) => {
    const found = [];
    const walk = (dir) => {
      if (!fs.existsSync(dir)) return;
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) {
          if (e.name !== 'node_modules' && !e.name.startsWith('.')) walk(p);
        } else if (exts.includes(path.extname(e.name).toLowerCase()) && fs.statSync(p).mtimeMs >= startedAt - 1000) {
          found.push(p);
        }
      }
    };
    if (outDir) walk(outDir);
    return found.sort();
  };
  return {
    list: normalizeMiddleware(raw?.middleware, 'zdymak'),
    ctx: { tool: 'zdymak', version: VERSION, command: cmd, flags, args: rest, argv, config: raw, configPath, outDir, startedAt, changedFiles, cwd: process.cwd(), env: process.env },
  };
}

export async function run(argv = process.argv.slice(2)) {
  const [cmd, ...rest0] = argv;
  const { flags, rest } = parseFlags(rest0);
  try {
    const dispatch = async () => {
      switch (cmd) {
        case 'build': await cmdBuild(flags); break;
        case 'video': await cmdVideo(flags); break;
        case 'reel': await cmdReel(flags); break;
        case 'screenshots': await cmdScreenshots(flags); break;
        case 'specs': cmdSpecs(); break;
        case 'capture': await runCapture(flags, rest); break;
        case 'check': await cmdCheck(flags, rest); break;
        case 'compare': await cmdCompare(flags, rest); break;
        case 'approve': case 'reject': cmdDecide(cmd, flags, rest); break;
        case 'help': case undefined: case '--help': case '-h': cmdHelp(); break;
        default:
          console.error(`Unknown command "${cmd}".\n`);
          cmdHelp();
          process.exitCode = 1;
      }
    };
    if (WRAPPED.has(cmd)) {
      const { list, ctx } = await middlewareContext(cmd, flags, rest, rest0);
      await runMiddleware(list, ctx, dispatch);
    } else {
      await dispatch();
    }
  } catch (e) {
    console.error(`\n✗ ${e.message}`);
    process.exitCode = 1;
  }
}
