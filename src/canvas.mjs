/** Shared canvas primitives (Skia via @napi-rs/canvas) used by the reel renderer. */

// System fonts (macOS) covering scripts the Brand face lacks — CJK, Arabic, Hebrew, Devanagari,
// Bengali — so LOCALIZED captions render real glyphs instead of tofu (▯▯). Latin/Cyrillic still come
// from Brand (listed first). Missing families are silently skipped, so this is safe on any OS.
// Japanese and Chinese share Han codepoints, and a Japanese font lacks many simplified characters (an empty box), so
// the order of the Han fonts follows the caption's language. A Mac may have no PingFang; Hiragino Sans GB is always
// there. Bangla Sangam MN has a true bold; Kohinoor Bangla's, made up by the renderer, leaves letters hollow.
const HAN = {
  ja: ['Hiragino Sans', 'PingFang SC', 'Hiragino Sans GB'],
  hans: ['PingFang SC', 'Hiragino Sans GB', 'Hiragino Sans'],
  hant: ['PingFang TC', 'PingFang SC', 'Hiragino Sans GB', 'Hiragino Sans'],
};
const OTHER_SCRIPTS = ['Apple SD Gothic Neo', 'Geeza Pro', 'Arial Hebrew', 'Kohinoor Devanagari', 'Bangla Sangam MN', 'Kohinoor Bangla'];

let captionLocale = null;

/** The language the captions drawn from now on are in (`zh`, `zh-Hant`, `ja`…); null when it is not known. */
export function setCaptionLocale(locale) {
  captionLocale = locale ?? null;
}

/** The system fonts behind Brand, as a CSS family list, in the order the caption's language needs. */
export function scriptFallback() {
  const tag = String(captionLocale ?? '');
  const han = !/^zh\b/i.test(tag) ? HAN.ja : /hant|tw|hk|mo/i.test(tag) ? HAN.hant : HAN.hans;
  return [...han, ...OTHER_SCRIPTS].map((family) => `"${family}"`).join(', ');
}

export const font = (sizePx, weight = 'bold') => `${weight} ${sizePx}px Brand, ${scriptFallback()}`;

/** #rrggbb + alpha → rgba() string. */
export function hexA(hex, a) {
  const n = parseInt(String(hex).replace('#', ''), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

/** #rrggbb → [r,g,b]. */
export function hexRgb(hex) {
  const n = parseInt(String(hex).replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Numerically integrated damped spring 0→1 (semi-implicit Euler) → per-frame lookup. Over-damped configs
 *  glide and settle (camera dolly); lighter damping gives a small overshoot. */
export function springSeries(frames, fps, { stiffness = 55, damping = 24, mass = 1.5 } = {}) {
  const dt = 1 / fps;
  let x = 0;
  let v = 0;
  const out = new Array(frames);
  for (let f = 0; f < frames; f++) {
    const a = (stiffness * (1 - x) - damping * v) / mass;
    v += a * dt;
    x += v * dt;
    out[f] = x;
  }
  return out;
}

/** Rounded-rectangle subpath (no fill/stroke). */
export function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

/** Vertical linear gradient top→bottom filling the whole canvas. */
export function fillVerticalGradient(ctx, w, h, top, bottom) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

/** Soft radial brand glow — "something is arriving" depth on a dark matte. */
export function radialGlow(ctx, cx, cy, radius, color, alpha) {
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
  g.addColorStop(0, hexA(color, alpha));
  g.addColorStop(1, hexA(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
}

/** Word-wrap `text` to `maxWidth` at the current font; returns line array. */
export function wrapLines(ctx, text, maxWidth) {
  const fits = (s) => ctx.measureText(s).width <= maxWidth;
  const lines = [];
  let line = '';
  const add = (piece, joiner) => {
    const test = line ? `${line}${joiner}${piece}` : piece;
    if (line && !fits(test)) {
      lines.push(line);
      line = piece;
    } else {
      line = test;
    }
  };
  for (const word of String(text).split(/\s+/)) {
    if (!UNSPACED.test(word)) {
      add(word, ' ');
      continue;
    }
    // Written without spaces: a line ends after a clause where it can, else between words.
    clauses(word).forEach((clause, i) => {
      const parts = fits(clause) ? [clause] : unspacedWords(clause);
      parts.forEach((part, j) => add(part, i + j === 0 ? ' ' : ''));
    });
  }
  if (line) lines.push(line);
  return lines;
}

// Kana and Han, the scripts written without spaces between words (Korean has them).
const UNSPACED = /[\u3040-\u30ff\u3400-\u9fff]/;
const CLOSING = /^[、。，．！？：；）」』】》…ーぁぃぅぇぉっゃゅょァィゥェォッャュョ]/;
const OPENING = /[（「『【《]$/;

const clauses = (s) => s.match(/[^、。，！？；]*[、。，！？；]+[）」』】》]*|[^、。，！？；]+$/g) ?? [s];

/** The words of a run with no spaces, a closing mark kept with the word before it and an opening one with the next. */
function unspacedWords(s) {
  const out = [];
  for (const { segment } of new Intl.Segmenter(captionLocale ?? 'ja', { granularity: 'word' }).segment(s)) {
    if (out.length && (CLOSING.test(segment) || OPENING.test(out.at(-1)))) out[out.length - 1] += segment;
    else out.push(segment);
  }
  return out;
}

/**
 * The size at which a one-line bold headline fits `maxWidth`: `size` where it does already, else smaller. `padding` is
 * what stands beside the words and shrinks with them (a pill's two ends), as a multiple of the size.
 */
export function fitTitle(ctx, text, size, maxWidth, padding = 0) {
  ctx.font = font(size, 'bold');
  const width = ctx.measureText(text).width + padding * size;
  return width <= maxWidth ? size : Math.floor((size * maxWidth) / width);
}

/** How much of the picture's width a one-line headline may take. */
export const TITLE_WIDTH = 0.92;

/** Typeset a centred caption block (bold title + optional lighter subtitle). Returns height drawn. */
export function drawCaption(ctx, { title, subtitle, centerX, top, maxWidth, titleSize, subSize, titleColor, subColor }) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  let y = top;
  ctx.font = font(titleSize, 'bold');
  ctx.fillStyle = titleColor;
  const titleLH = Math.round(titleSize * 1.12);
  for (const ln of wrapLines(ctx, title, maxWidth)) {
    ctx.fillText(ln, centerX, y);
    y += titleLH;
  }
  if (subtitle) {
    y += Math.round(titleSize * 0.28);
    ctx.font = font(subSize, 'regular');
    ctx.fillStyle = subColor;
    const subLH = Math.round(subSize * 1.3);
    for (const ln of wrapLines(ctx, subtitle, maxWidth)) {
      ctx.fillText(ln, centerX, y);
      y += subLH;
    }
  }
  return y - top;
}

/** Height a caption block WOULD occupy (mirror of drawCaption's layout), for vertical centring. */
export function measureCaption(ctx, { title, subtitle, maxWidth, titleSize, subSize }) {
  ctx.font = font(titleSize, 'bold');
  let h = wrapLines(ctx, title, maxWidth).length * Math.round(titleSize * 1.12);
  if (subtitle) {
    h += Math.round(titleSize * 0.28);
    ctx.font = font(subSize, 'regular');
    h += wrapLines(ctx, subtitle, maxWidth).length * Math.round(subSize * 1.3);
  }
  return h;
}
