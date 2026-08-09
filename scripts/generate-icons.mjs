import sharp from 'sharp';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const svg = readFileSync(join(root, 'public', 'favicon.svg'));

const outs = [
  ['public/pwa-512x512.png', 512],
  ['public/pwa-192x192.png', 192],
  ['public/apple-touch-icon.png', 180],
  ['public/favicon-32x32.png', 32],
  ['public/favicon.ico', 48],
];

for (const [rel, size] of outs) {
  await sharp(svg).resize(size, size).png().toFile(join(root, rel));
  console.log('wrote', rel);
}
