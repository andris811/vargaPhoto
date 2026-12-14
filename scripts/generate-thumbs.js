const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const CATEGORIES = ['nature', 'landscape', 'street', 'portrait', 'film', 'architecture', 'other'];
const IMAGES_ROOT = path.join(__dirname, '..', 'assets', 'images');
const IMAGE_RE = /\.(jpg|jpeg|png|webp)$/i;

const VARIANTS = [
  { dir: 'web', size: '1920x1920>', quality: 78, suffix: '' },
  { dir: 'thumbs', size: '800x800>', quality: 75, suffix: '' },
  { dir: 'thumbs', size: '400x400>', quality: 72, suffix: '-400' },
];

function hasMagick() {
  try {
    execFileSync('magick', ['-version'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

if (!hasMagick()) {
  console.error('❌ ImageMagick (`magick`) is required. Install it first.');
  process.exit(1);
}

console.log('⏳ Generating optimized images...');

let processed = 0;

// Optimized hero image (referenced by CSS + hero rotation)
const heroSource = ['hero.jpeg', 'hero.jpg', 'hero.png']
  .map((name) => path.join(IMAGES_ROOT, name))
  .find((candidate) => fs.existsSync(candidate));

if (heroSource) {
  try {
    execFileSync('magick', [
      heroSource,
      '-auto-orient',
      '-strip',
      '-resize',
      '1920x1920>',
      '-quality',
      '78',
      path.join(IMAGES_ROOT, 'hero.webp'),
    ]);
    processed += 1;
  } catch (error) {
    console.error('❌ Failed hero.webp:', error.message);
  }
}

CATEGORIES.forEach((category) => {
  const categoryPath = path.join(IMAGES_ROOT, category);
  if (!fs.existsSync(categoryPath)) return;

  VARIANTS.forEach(({ dir }) => {
    const target = path.join(categoryPath, dir);
    if (!fs.existsSync(target)) fs.mkdirSync(target, { recursive: true });
  });

  fs.readdirSync(categoryPath)
    .filter((file) => IMAGE_RE.test(file))
    .forEach((file) => {
      const input = path.join(categoryPath, file);
      const base = file.replace(/\.[^/.]+$/, '').toLowerCase();

      VARIANTS.forEach(({ dir, size, quality, suffix }) => {
        const output = path.join(categoryPath, dir, `${base}${suffix}.webp`);
        try {
          execFileSync('magick', [
            input,
            '-auto-orient',
            '-strip',
            '-resize',
            size,
            '-quality',
            String(quality),
            output,
          ]);
          processed += 1;
        } catch (error) {
          console.error(`❌ Failed ${dir}/${base}${suffix}:`, error.message);
        }
      });
    });
});

console.log(`✅ Optimized images complete (${processed} files written).`);
