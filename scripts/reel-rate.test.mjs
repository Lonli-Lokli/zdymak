// A reel shows every frame of its footage: a 30 fps clip in a 30 fps reel keeps its 30 frames a second, and a 60 fps
// one its 60. ffmpeg reads a looped still at 25 fps unless told otherwise, and the matte under the footage is one, so
// every reel was composited at 25 and five frames of each second were another's copy (seen on 2026-12-23).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { buildMontage } from '../src/montage.mjs';

const run = (cmd, args) => {
  const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 26 });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout + r.stderr;
};

const hasFfmpeg = spawnSync('ffmpeg', ['-version'], { encoding: 'utf8' }).status === 0;

/** The frames of [file] that are a new picture: a copy, encoded again, differs from its original by under 0.1. */
function distinct(file) {
  const log = run('ffmpeg', ['-v', 'error', '-i', file, '-an', '-vf',
    'tblend=all_mode=difference,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-', '-f', 'null', '-']);
  return 1 + [...log.matchAll(/YAVG=([\d.]+)/g)].filter((m) => Number(m[1]) > 0.5).length;
}

for (const fps of [30, 60]) {
  test(`a ${fps} fps clip keeps every frame in a ${fps} fps reel`, { skip: !hasFfmpeg && 'no ffmpeg' }, async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'reel-rate-'));
    try {
      const clip = path.join(dir, 'clip.mp4');
      const outFile = path.join(dir, 'reel.mp4');
      run('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', `testsrc2=s=180x320:r=${fps}:d=2`, '-pix_fmt', 'yuv420p', '-crf', '10', clip]);
      const frames = distinct(clip);
      assert.ok(frames >= 2 * fps - 1, `the clip itself moves on every frame, counted ${frames}`);
      await buildMontage({
        segments: [{ clip, from: 0, dur: 1 }, { clip, from: 1, dur: 1 }],
        brand: {}, theme: { bleed: true, vignette: 0 }, transition: 'cut', outFile, spec: { w: 180, h: 320, fps },
      });
      assert.ok(distinct(outFile) >= 2 * fps - 2, `${distinct(outFile)} of the reel's ${2 * fps} frames are new pictures`);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
}
