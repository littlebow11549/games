/* Produce two transparent 512 × 220 wordmarks from the approved Brave Guy dialogue atlas.
 * The original face pixels supply the shared name and Japanese punctuation. Hand-drawn
 * vector strokes supply the four new characters. The burst belongs to the atlas compositor.
 */
const assert = require('node:assert/strict');
const sharp = require('sharp');

const WIDTH = 512;
const HEIGHT = 220;
const PIXELS = WIDTH * HEIGHT;

// Editable outlines in a common 154 × 141 coordinate system.
const glyphs = {
  tui: [
    "M20 6 L37 2 L36 105 Q36 116 27 120 L7 124 L1 109 L18 110 L20 105 Z",
    "M3 34 L45 30 L42 42 L0 48 L1 39 Z",
    "M0 73 L45 54 L42 68 L4 88 Z",
    "M63 2 L80 5 L70 20 L59 35 L42 48 L36 39 L49 24 Z",
    "M88 3 L100 1 L110 13 L96 21 Z",
    "M54 27 L69 19 L68 119 L52 124 Z",
    "M61 26 L127 19 L123 33 L61 39 Z",
    "M67 49 L122 43 L119 56 L65 62 Z",
    "M65 71 L120 66 L118 79 L65 85 Z",
    "M61 96 L127 91 L123 108 L63 114 Z",
    "M86 27 L101 24 L99 101 L83 102 Z",
  ],
  zhang: [
    "M17 9 L29 5 L42 20 L27 25 Z",
    "M56 4 L72 0 L70 25 L55 27 Z",
    "M94 6 L111 4 L98 21 L81 25 Z",
    "M7 29 L123 23 L122 47 L108 51 L108 37 L20 43 L18 53 L5 56 Z",
    "M28 46 L101 41 L99 64 L27 69 Z M44 54 L44 62 L84 59 L85 51 Z",
    "M19 77 Q69 75 99 69 L108 78 Q67 85 23 87 Z",
    "M21 92 L108 85 L105 96 L19 102 Z",
    "M4 108 L124 99 L122 112 L1 121 Z",
    "M60 79 L75 77 L75 122 L72 128 L63 133 L44 133 L35 119 L53 121 Q60 121 60 113 Z",
  ],
  no: [
    "M69 8 C101 4 124 20 124 48 C125 70 111 90 94 99 L81 105 L69 90 L82 83 C98 74 107 63 107 50 C107 34 96 26 78 26 C73 53 61 82 44 100 C33 112 21 113 11 101 C1 89 1 76 5 59 C12 33 37 13 69 8 Z M56 30 C39 35 25 48 21 64 C18 76 19 84 25 87 C32 90 48 64 56 30 Z",
  ],
  da: [
    "M20 6 L37 2 L36 105 Q36 116 27 120 L7 124 L1 109 L18 110 L20 105 Z",
    "M3 34 L45 30 L42 42 L0 48 L1 39 Z",
    "M0 73 L45 54 L42 68 L4 88 Z",
    "M49 20 L128 13 L123 30 L49 36 L45 31 Z",
    "M84 24 L102 23 L101 108 Q101 119 91 122 L65 125 L55 109 L79 109 L84 105 Z",
  ],
};

const layout = {
  zh: [
    ['tui', 251, 51, 114, 119], ['zhang', 353, 44, 116, 121],
  ],
  ja: [
    ['no', 212, 81, 65, 69], ['zhang', 264, 55, 89, 111], ['da', 346, 51, 96, 111],
  ],
};

// Measured colours along each approved title's upward-sloping face.
const palettes = {
  zh: [[54,[26,240,8]], [74,[19,242,2]], [96,[25,246,3]], [104,[80,242,2]],
       [113,[239,241,0]], [144,[251,240,2]], [174,[246,232,2]]],
  ja: [[54,[20,242,6]], [75,[23,245,1]], [95,[28,241,2]], [104,[175,244,1]],
       [114,[250,240,1]], [145,[253,240,1]], [174,[246,232,2]]],
};

function extractSharedFaces(pixels, language) {
  const coloured = new Uint8Array(PIXELS);
  for (let i = 0; i < PIXELS; i++) {
    const offset = i * 4;
    const green = pixels[offset + 1];
    coloured[i] = green > 86 && green - pixels[offset + 2] > 64 && pixels[offset + 3] > 96;
  }

  const mask = new Uint8Array(PIXELS);
  const queue = new Int32Array(PIXELS);
  for (let start = 0; start < PIXELS; start++) {
    if (!coloured[start]) continue;
    coloured[start] = 0;
    queue[0] = start;
    let count = 1, left = WIDTH, right = 0;
    for (let n = 0; n < count; n++) {
      const i = queue[n], x = i % WIDTH;
      left = Math.min(left, x);
      right = Math.max(right, x);
      const neighbors = [x ? i - 1 : -1, x < WIDTH - 1 ? i + 1 : -1, i - WIDTH, i + WIDTH];
      for (const next of neighbors) {
        if (!coloured[next]) continue;
        coloured[next] = 0;
        queue[count++] = next;
      }
    }
    const shared = language === 'zh' ? right < 269 : right < 217 || left > 438;
    if (shared && count > 90) {
      for (let n = 0; n < count; n++) mask[queue[n]] = 255;
    }
  }
  assert(mask.reduce((count, a) => count + (a > 0), 0) > 8000, 'The approved prefix could not be identified');
  return mask;
}

// Expand a face by a fractional radius and retain antialiasing at the outer edge.
function spread(mask, radius) {
  const result = new Uint8Array(PIXELS);
  const r = Math.ceil(radius);
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const alpha = mask[y * WIDTH + x];
      if (!alpha) continue;
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          const px = x + dx, py = y + dy;
          if (px < 0 || py < 0 || px >= WIDTH || py >= HEIGHT) continue;
          const coverage = Math.max(0, Math.min(1, radius + .5 - Math.hypot(dx, dy)));
          const i = py * WIDTH + px;
          result[i] = Math.max(result[i], Math.round(alpha * coverage));
        }
      }
    }
  }
  return result;
}

async function drawFace([name, left, top, width, height]) {
  const paths = glyphs[name].map(d => `<path fill-rule="evenodd" d="${d}"/>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="154" height="141" viewBox="0 0 154 141">
    <g fill="white" transform="matrix(1 -0.045 -0.17 1 22 6)">${paths}</g></svg>`;
  const original = await sharp(Buffer.from(svg), {density: 216}).ensureAlpha().png().toBuffer();
  const shear = name === 'no' ? -.015 : -.11;
  const tilted = await sharp(original).affine([[1, shear], [-.035, 1]], {background: '#00000000'})
    .trim({threshold: 1}).png().toBuffer();
  const image = await sharp(tilted).resize(width, height, {fit: 'fill'}).ensureAlpha().raw().toBuffer();
  const mask = new Uint8Array(PIXELS);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      mask[(top + y) * WIDTH + left + x] = image[4 * (y * width + x) + 3];
    }
  }
  return spread(mask, 1.3);
}

function solidShadow(face) {
  const outline = spread(face, 4.25);
  const shadow = new Uint8Array(PIXELS);
  for (let dy = 0; dy <= 12; dy++) {
    const dx = Math.round(dy * .42);
    for (let y = 0; y < HEIGHT - dy; y++) {
      for (let x = 0; x < WIDTH - dx; x++) {
        const i = (y + dy) * WIDTH + x + dx;
        shadow[i] = Math.max(shadow[i], outline[y * WIDTH + x]);
      }
    }
  }
  return shadow;
}

function colourAt(stops, height) {
  let k = 0;
  while (k < stops.length - 2 && height > stops[k + 1][0]) k++;
  const [a, start] = stops[k], [b, end] = stops[k + 1];
  const t = Math.max(0, Math.min(1, (height - a) / (b - a)));
  return start.map((value, channel) => Math.round(value + (end[channel] - value) * t));
}

async function buildWordmark(atlas, language) {
  const reference = await sharp(atlas).extract({
    left: language === 'zh' ? 0 : 1024, top: 0, width: WIDTH, height: HEIGHT,
  }).ensureAlpha().raw().toBuffer();
  const native = extractSharedFaces(reference, language);
  const newFaces = new Uint8Array(PIXELS);
  for (const spec of layout[language]) {
    const mask = await drawFace(spec);
    for (let i = 0; i < PIXELS; i++) {
      assert(!(mask[i] > 128 && Math.max(native[i], newFaces[i]) > 128),
        `${language} ${spec[0]} intersects the neighbouring glyph`);
      newFaces[i] = Math.max(newFaces[i], mask[i]);
    }
  }
  const face = Uint8Array.from(native, (a, i) => Math.max(a, newFaces[i]));
  const shadow = solidShadow(face);
  const nativeHighlight = spread(native, 2.4);
  const out = Buffer.alloc(PIXELS * 4);
  for (let i = 0; i < PIXELS; i++) {
    const offset = i * 4, x = i % WIDTH, y = Math.floor(i / WIDTH);
    const alpha = newFaces[i] / 255;
    const nativePixel = nativeHighlight[i] > 0 && reference[offset + 1] > 55;
    out[offset + 3] = shadow[i];
    assert(!(shadow[i] > 130 && reference[offset + 3] < 150), 'Wordmark extends beyond the original burst');
    const colour = alpha ? colourAt(palettes[language], y + .085 * (x - 350)) : null;
    const topEdge = y > 1 && x > 0 ? Math.max(0, (newFaces[i] - newFaces[i - 2 * WIDTH + 1]) / 255) : 0;
    for (let channel = 0; channel < 3; channel++) {
      const underlying = nativePixel ? reference[offset + channel] : 3;
      const gleam = colour ? colour[channel] + (255 - colour[channel]) * topEdge * .47 : 0;
      out[offset + channel] = Math.round(underlying * (1 - alpha) + gleam * alpha);
    }
  }
  return sharp(out, {raw: {width: WIDTH, height: HEIGHT, channels: 4}}).png().toBuffer();
}

async function buildCjk(atlas) {
  const [zh, ja] = await Promise.all([buildWordmark(atlas, 'zh'), buildWordmark(atlas, 'ja')]);
  return {zh, ja};
}

module.exports = {buildCjk};
