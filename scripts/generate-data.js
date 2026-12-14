const fs = require('fs');
const path = require('path');

const CATEGORIES = ['nature', 'portrait', 'landscape', 'street', 'film', 'other'];
const IMAGES_ROOT = path.join(__dirname, '..', 'assets', 'images');
const OUTPUT_FILE = path.join(__dirname, '..', 'js', 'gallery-data.js');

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
        const title = base
          .replace(/[-_]/g, ' ')
          .replace(/\b\w/g, (c) => c.toUpperCase());

        outputContent += `  {
    src: "assets/images/${category}/web/${base}.webp",
    thumb: "assets/images/${category}/thumbs/${base}.webp",
    thumbSrcset: "assets/images/${category}/thumbs/${base}-400.webp 400w, assets/images/${category}/thumbs/${base}.webp 800w",
    category: "${category}",
    title: "${title}"
  },\n`;
      });
  }
});

outputContent += `];

export default galleryData;`;

fs.writeFileSync(OUTPUT_FILE, outputContent);
console.log(`✅ Gallery data saved to ${OUTPUT_FILE}`);
