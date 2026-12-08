#!/usr/bin/env node
// Raises (or lowers) the contrast of the images of a category, as PNG.
// The contrast pivots on the middle grey: every colour moves away from it by FACTOR (1 leaves the image as it is,
// 1.2 is a clear boost, below 1 flattens it). The transparency of an image is kept.
//
// By default nothing in images/ changes: the result goes to preview/<category>/, to look at it first. With --write
// the images are overwritten in place. It is NOT idempotent: every --write run adds contrast again, so run it once
// over committed images (git restores them) and commit the result.
//
// Usage: node scripts/contrast-images.mjs [category...] [--factor=1.2] [--write] [--only=<name>,<name>]
//        default category: weapons
// Then run `make thumbs` so images/thumbs/ picks the new images up.
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const option = (name) => args.find((a) => a.startsWith(`--${name}=`))?.split('=')[1];
const write = args.includes('--write');
const factor = Number(option('factor') ?? 1.2);
const only = option('only')?.split(',').map((name) => name.replace(/\.png$/, ''));
const categories = args.filter((a) => !a.startsWith('--'));
if (categories.length === 0) categories.push('weapons');

if (!Number.isFinite(factor) || factor <= 0 || factor > 3) {
  console.error(`Invalid --factor '${option('factor')}': a number above 0 and up to 3 (1 changes nothing)`);
  process.exit(1);
}

// out = factor × in + offset, with the middle grey (128) as the fixed point
const offset = 128 * (1 - factor);

let done = 0;
for (const category of categories) {
  const dir = join(root, 'images', category);
  if (!existsSync(dir)) {
    console.error(`images/${category} not found`);
    process.exit(1);
  }
  const outDir = write ? dir : join(root, 'preview', category);
  mkdirSync(outDir, { recursive: true });
  const files = readdirSync(dir).filter(
    (f) => f.toLowerCase().endsWith('.png') && (!only || only.includes(f.replace(/\.png$/, ''))),
  );
  for (const file of files) {
    const source = join(dir, file);
    const meta = await sharp(source).metadata();
    // One multiplier per channel: the alpha channel, when there is one, is left alone
    const colours = meta.hasAlpha ? meta.channels - 1 : meta.channels;
    const a = [...Array(colours).fill(factor), ...(meta.hasAlpha ? [1] : [])];
    const b = [...Array(colours).fill(offset), ...(meta.hasAlpha ? [0] : [])];
    // Read into memory first: the target may be the source
    const buffer = await sharp(source).linear(a, b).png({ compressionLevel: 9 }).toBuffer();
    await sharp(buffer).toFile(join(outDir, file));
    done++;
  }
  console.log(`images/${category}: ${files.length} image(s) at contrast ×${factor} -> ${write ? 'in place' : `preview/${category}/`}`);
}
console.log(write ? `${done} image(s) overwritten` : `${done} preview(s) written, images/ untouched (add --write to apply)`);
