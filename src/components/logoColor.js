// Group similar JPEG shades, favouring saturated ink over neutral lettering.
export function logoColor(pixels) {
  const buckets = new Map();
  for (let i = 0; i < pixels.length; i += 4) {
    const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
    const min = Math.min(r, g, b);
    const chroma = Math.max(r, g, b) - min;
    if (pixels[i + 3] < 128 || min >= 230 || chroma < 20) continue;

    const key = (r >> 5) * 64 + (g >> 5) * 8 + (b >> 5);
    const bucket = buckets.get(key) || { r: 0, g: 0, b: 0, score: 0 };
    bucket.r += r;
    bucket.g += g;
    bucket.b += b;
    bucket.score += chroma;
    buckets.set(key, bucket);
  }

  let best;
  for (const bucket of buckets.values()) {
    if (!best || bucket.score > best.score) best = bucket;
  }
  if (!best) return null;
  // Raise brightness for neon lighting without changing channel ratios.
  const peak = Math.max(best.r, best.g, best.b);
  return [best.r / peak, best.g / peak, best.b / peak];
}

const colors = new Map();

export function readLogo(image) {
  if (!colors.has(image.src)) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 200;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(image, 0, 0, 200, 200);
    colors.set(image.src, logoColor(ctx.getImageData(0, 0, 200, 200).data));
  }
  return colors.get(image.src);
}
