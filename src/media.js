// URLs for the backend's smaller copies of images (backend/app/images.py):
//   /img/<width>.webp?src=…  a resized WebP
//   /img/<width>.mp4?src=…   an animated GIF as a muted video

// Must match WIDTHS in backend/app/images.py.
const WIDTHS = [320, 480, 640, 960, 1280, 1920];

export function canOptimize(src) {
  if (typeof src !== 'string') return false;
  if (/\.svg(\?|#|$)/i.test(src)) return false;
  return (src.startsWith('/') && !src.startsWith('//') && !src.startsWith('/img/')) || src.startsWith('https://');
}

export const isGif = (src) => /\.gif(\?|#|$)/i.test(src);

function snap(width) {
  return WIDTHS.find(w => w >= width) ?? WIDTHS[WIDTHS.length - 1];
}

// `aspect` (width / height) crops the centre to that shape first; pass the box's aspect
// for object-fit: cover images, so `sizes` can simply be the box width.
export function imageUrl(src, width, format = 'webp', aspect) {
  const ar = aspect ? `&ar=${aspect.toFixed(2)}` : '';
  return `/img/${snap(width)}.${format}?src=${encodeURIComponent(src)}${ar}`;
}

export function srcSet(src, widths, aspect) {
  return widths.map(w => `${imageUrl(src, w, 'webp', aspect)} ${snap(w)}w`).join(', ');
}
