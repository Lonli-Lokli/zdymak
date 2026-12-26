// A caption's characters come from its own language's font: one game's Chinese captions had empty boxes, drawn with the
// Japanese font, and its Bengali headlines had hollow letters (2026-12-26).
import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import { font, setCaptionLocale } from '../src/canvas.mjs';
import { registerFonts } from '../src/fonts.mjs';

registerFonts();
afterEach(() => setCaptionLocale(null));

const at = (family) => font(40).indexOf(`"${family}"`);

test('Chinese is drawn with a Chinese font before the Japanese one, which lacks its simplified characters', () => {
  for (const locale of ['zh', 'zh-CN', 'zh-Hans']) {
    setCaptionLocale(locale);
    assert.ok(at('PingFang SC') < at('Hiragino Sans'), locale);
    assert.ok(at('Hiragino Sans GB') < at('Hiragino Sans'), locale);
  }
  setCaptionLocale('ja');
  assert.ok(at('Hiragino Sans') < at('PingFang SC'));
});

test('Traditional Chinese takes its own fonts first', () => {
  for (const locale of ['zh-TW', 'zh-Hant', 'zh-HK']) {
    setCaptionLocale(locale);
    assert.ok(at('PingFang TC') >= 0 && at('PingFang TC') < at('PingFang SC'), locale);
    assert.ok(at('PingFang SC') < at('Hiragino Sans'), locale);
  }
});

test('Bengali is drawn with a font that has a true bold', () => {
  assert.ok(at('Bangla Sangam MN') >= 0 && at('Bangla Sangam MN') < at('Kohinoor Bangla'));
});

test('no simplified character is an empty box', { skip: !GlobalFonts.has('Hiragino Sans GB') && !GlobalFonts.has('PingFang SC') }, () => {
  setCaptionLocale('zh');
  const ink = (ch) => {
    const c = createCanvas(80, 80);
    const ctx = c.getContext('2d');
    ctx.font = font(60);
    ctx.fillText(ch, 5, 65);
    return Buffer.from(ctx.getImageData(0, 0, 80, 80).data).toString('base64');
  };
  const box = ink('\u{10FFFE}');
  for (const ch of '戏马两镇张启倾动变') assert.notEqual(ink(ch), box, ch);
});
