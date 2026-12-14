const fs = require('fs');
const path = require('path');

const CATEGORIES = ['nature', 'landscape', 'street', 'portrait', 'film', 'architecture', 'other'];
const IMAGES_ROOT = path.join(__dirname, '..', 'assets', 'images');
const OUTPUT_FILE = path.join(__dirname, '..', 'js', 'gallery-data.js');
const META_FILE = path.join(__dirname, 'photo-meta.json');

let photoMeta = {};
if (fs.existsSync(META_FILE)) {
  try {
    photoMeta = JSON.parse(fs.readFileSync(META_FILE, 'utf8'));
  } catch (error) {
    console.error('❌ Invalid photo-meta.json:', error.message);
    process.exit(1);
  }
}

console.log('⏳ Generating gallery data...');

let outputContent = `// Auto-generated at ${new Date().toISOString()}
const galleryData = [
`;

CATEGORIES.forEach((category) => {
  const webPath = path.join(IMAGES_ROOT, category, 'web');

  if (fs.existsSync(webPath)) {
    fs.readdirSync(webPath)
      .filter((file) => /\.webp$/i.test(file))
      .forEach((file) => {
        const base = file.replace(/\.[^/.]+$/, '');
        const humanized = base
          .replace(/[-_]/g, ' ')
          .replace(/\b\w/g, (c) => c.toUpperCase());

        const meta = photoMeta[`${category}/${base}`] || {};
        const title = meta.title || humanized;
        const alt = meta.alt || `${title} — ${category} photography by Andras Varga`;
        const location = meta.location || '';

        outputContent += `  {
    src: "assets/images/${category}/web/${base}.webp",
    thumb: "assets/images/${category}/thumbs/${base}.webp",
    thumbSrcset: "assets/images/${category}/thumbs/${base}-400.webp 400w, assets/images/${category}/thumbs/${base}.webp 800w",
    category: "${category}",
    title: ${JSON.stringify(title)},
    alt: ${JSON.stringify(alt)},
    location: ${JSON.stringify(location)}
  },\n`;
      });
  }
});

outputContent += `];

export default galleryData;`;

fs.writeFileSync(OUTPUT_FILE, outputContent);
console.log(`✅ Gallery data saved to ${OUTPUT_FILE}`);
