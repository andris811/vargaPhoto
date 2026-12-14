const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const CATEGORIES = ['nature', 'landscape', 'street', 'portrait', 'film', 'architecture', 'other'];
const ASSETS_ROOT = path.join(__dirname, '..', 'assets');
const IMAGES_ROOT = path.join(ASSETS_ROOT, 'images');
const IMAGE_RE = /\.(jpg|jpeg|png|webp)$/i;

const VARIANTS = [
  { dir: 'web', size: '1920x1920>', quality: 78, suffix: '' },
  { dir: 'thumbs', size: '800x800>', quality: 75, suffix: '' },
  { dir: 'thumbs', size: '400x400>', quality: 72, suffix: '-400' },
];
const HERO_VARIANT = { dir: 'hero', size: '2560x2560>', quality: 88, watermarkOpacity: 0.18 };

const LOGO_VARIANTS = [
  { src: 'av_photo_logo_light.png', out: 'av_photo_logo_light.webp' },
  { src: 'av_photo_logo_dark.png', out: 'av_photo_logo_dark.webp' },
];
const LOGO_HEIGHT = 300;

const WATERMARK = {
  light: path.join(ASSETS_ROOT, 'av_photo_watermark_light.png'),
  dark: path.join(ASSETS_ROOT, 'av_photo_watermark_dark.png'),
  widthRatio: 0.2,
  marginRatio: 0.03,
  luminanceThreshold: 0.5,
};

function hasMagick() {
  try {
    execFileSync('magick', ['-version'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function magick(args) {
  return execFileSync('magick', args, { encoding: 'utf8' });
}

function hasWatermarks() {
  return fs.existsSync(WATERMARK.light) && fs.existsSync(WATERMARK.dark);
}

// Pick the watermark ink that contrasts with the bottom-right corner,
// which is where the mark is placed.
function pickWatermark(input) {
  if (!hasWatermarks()) return null;

  const luminance = parseFloat(
    magick([
      input,
      '-auto-orient',
      '-colorspace',
      'Gray',
      '-gravity',
      'southeast',
      '-crop',
      '40%x40%+0+0',
      '+repage',
      '-format',
      '%[fx:mean]',
      'info:',
    ])
  );

  return luminance >= WATERMARK.luminanceThreshold ? WATERMARK.dark : WATERMARK.light;
}

function resizedSize(input, size) {
  const output = magick([input, '-auto-orient', '-resize', size, '-format', '%w %h', 'info:']);
  const [width, height] = output.trim().split(/\s+/).map(Number);
  return { width, height };
}

function renderVariant(input, output, variant, watermark, watermarkOpacity = 1) {
  const base = [input, '-auto-orient', '-strip', '-resize', variant.size];

  if (!watermark) {
    magick([...base, '-quality', String(variant.quality), output]);
    return;
  }

  const { width } = resizedSize(input, variant.size);
  const markWidth = Math.max(1, Math.round(width * WATERMARK.widthRatio));
  const margin = Math.max(1, Math.round(width * WATERMARK.marginRatio));

  magick([
    ...base,
    '(',
    watermark,
    '-strip',
    ...(watermarkOpacity < 1 ? ['-channel', 'A', '-evaluate', 'multiply', String(watermarkOpacity), '+channel'] : []),
    '-trim',
    '+repage',
    '-resize',
    `${markWidth}x`,
    ')',
    '-gravity',
    'southeast',
    '-geometry',
    `+${margin}+${margin}`,
    '-compose',
    'over',
    '-composite',
    '-quality',
    String(variant.quality),
    output,
  ]);
}

if (!hasMagick()) {
  console.error('❌ ImageMagick (`magick`) is required. Install it first.');
  process.exit(1);
}

console.log('⏳ Generating optimized images...');

let processed = 0;

// Brand logos (used in the navbar and hero title)
LOGO_VARIANTS.forEach(({ src, out }) => {
  const input = path.join(ASSETS_ROOT, src);
  if (!fs.existsSync(input)) return;

  try {
    magick([
      input,
      '-strip',
      '-resize',
      `x${LOGO_HEIGHT}`,
      '-quality',
      '82',
      path.join(ASSETS_ROOT, out),
    ]);
    processed += 1;
  } catch (error) {
    console.error(`❌ Failed ${out}:`, error.message);
  }
});

// Optimized hero image (referenced by CSS + hero rotation)
const heroSource = ['hero.jpeg', 'hero.jpg', 'hero.png']
  .map((name) => path.join(IMAGES_ROOT, name))
  .find((candidate) => fs.existsSync(candidate));

if (heroSource) {
  try {
    renderVariant(heroSource, path.join(IMAGES_ROOT, 'hero.webp'), HERO_VARIANT, pickWatermark(heroSource), HERO_VARIANT.watermarkOpacity);
    processed += 1;
  } catch (error) {
    console.error('❌ Failed hero.webp:', error.message);
  }
}

if (!hasWatermarks()) {
  console.warn('⚠️  Watermark assets missing — photos will be generated without a watermark.');
}

CATEGORIES.forEach((category) => {
  const categoryPath = path.join(IMAGES_ROOT, category);
  if (!fs.existsSync(categoryPath)) return;

  VARIANTS.forEach(({ dir }) => {
    const target = path.join(categoryPath, dir);
    if (!fs.existsSync(target)) fs.mkdirSync(target, { recursive: true });
  });
  const heroTarget = path.join(categoryPath, HERO_VARIANT.dir);
  if (!fs.existsSync(heroTarget)) fs.mkdirSync(heroTarget, { recursive: true });

  fs.readdirSync(categoryPath)
    .filter((file) => IMAGE_RE.test(file))
    .forEach((file) => {
      const input = path.join(categoryPath, file);
      const base = file.replace(/\.[^/.]+$/, '').toLowerCase();
      const watermark = pickWatermark(input);

      try {
        renderVariant(input, path.join(heroTarget, `${base}.webp`), HERO_VARIANT, watermark, HERO_VARIANT.watermarkOpacity);
        processed += 1;
      } catch (error) {
        console.error(`❌ Failed hero/${base}:`, error.message);
      }

      VARIANTS.forEach((variant) => {
        const { dir, suffix } = variant;
        const output = path.join(categoryPath, dir, `${base}${suffix}.webp`);
        try {
          renderVariant(input, output, variant, watermark);
          processed += 1;
        } catch (error) {
          console.error(`❌ Failed ${dir}/${base}${suffix}:`, error.message);
        }
      });
    });
});

console.log(`✅ Optimized images complete (${processed} files written).`);
