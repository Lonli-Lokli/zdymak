// A caption in any language stands whole on the picture: its characters come from its own language's font, a headline
// longer than the picture is set smaller, and Japanese or Chinese, written without spaces, wraps. One game's nineteen
// languages (2026-12-26) had empty boxes in Chinese, and Russian, Ukrainian and Japanese lines cut at both sides.
import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import { fitTitle, font, setCaptionLocale, wrapLines } from '../src/canvas.mjs';
import { registerFonts } from '../src/fonts.mjs';
import { drawLabel } from '../src/premium.mjs';

registerFonts();
afterEach(() => setCaptionLocale(null));

/** A context whose every character is ten wide, so a wrap is about the text and not this machine's fonts. */
const tens = { measureText: (s) => ({ width: [...s].length * 10 }) };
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

test('a line without spaces wraps, at a clause before a word', () => {
  setCaptionLocale('ja');
  const sub = 'ネットを道具の下へドラッグ。傾きをオンにすれば、傾けて動かせます。';
  assert.deepEqual(wrapLines(tens, sub, 260), ['ネットを道具の下へドラッグ。傾きをオンにすれば、', '傾けて動かせます。']);
  assert.deepEqual(wrapLines(tens, sub, 1000), [sub]);
});

test('a clause wider than the line breaks between words, and no line begins with a closing mark', () => {
  for (const [locale, text] of [
    ['ja', '落ちてくる道具に触れるとキャッチ。「指」を離すと投げ上げます。'],
    ['zh', '把网拖到道具下方，或开启倾斜来移动网（手机）。'],
  ]) {
    setCaptionLocale(locale);
    for (let w = 60; w <= 200; w += 10) {
      const lines = wrapLines(tens, text, w);
      assert.equal(lines.join(''), text);
      for (const ln of lines) {
        assert.ok(ln.length * 10 <= w, `${ln} in ${w}`);
        assert.doesNotMatch(ln, /^[、。，）」]/);
        assert.doesNotMatch(ln, /[「（]$/);
      }
    }
  }
});

test('a line with spaces wraps as it did, Korean and mixed text too', () => {
  assert.deepEqual(wrapLines(tens, 'one two three', 70), ['one two', 'three']);
  assert.deepEqual(wrapLines(tens, '하나 둘 셋넷', 40), ['하나 둘', '셋넷']);
  assert.deepEqual(wrapLines(tens, 'Drum 小鼓', 80), ['Drum 小鼓']);
});

test('a headline that fits keeps its size, a longer one is set smaller until it fits', () => {
  const ctx = createCanvas(10, 10).getContext('2d');
  assert.equal(fitTitle(ctx, 'Short', 90, 1200), 90);
  const long = 'Кидайте двома великими пальцями, кидайте двома';
  const size = fitTitle(ctx, long, 90, 1200);
  assert.ok(size < 90);
  ctx.font = font(size, 'bold');
  const { width } = ctx.measureText(long);
  assert.ok(width <= 1200 && width > 1150, `${width}`);
});

for (const label of [false, true]) {
  test(`a long headline stays inside the picture, ${label ? 'on its pill' : 'plain'}`, () => {
    const [W, H] = [1320, 2868];
    const ctx = createCanvas(W, H).getContext('2d');
    const th = { headlineScale: 0.068, label, captionAnchor: 'top', labelColor: '#000000', subColor: '#000000', pillFill: '#ff0000', pillOpacity: 1 };
    drawLabel(ctx, W, H, { title: 'Бросайте двумя большими пальцами, бросайте', sub: '' }, th, 1);
    for (const x of [0, W - 20]) {
      const { data } = ctx.getImageData(x, 0, 20, 600);
      assert.ok(data.every((v) => v === 0), `ink at the edge, x ${x}`);
    }
  });
}
