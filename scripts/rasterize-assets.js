/**
 * Rasterize SVG sources in assets/ to PNGs required by Expo.
 * Run: npm run assets:png   (requires devDependency `sharp`)
 *
 * Expo expects PNG (or JPEG) for native icon, adaptive foreground, splash,
 * and web favicon — not SVG at build time. Keep *.svg as editable sources.
 */
const path = require('path');
const fs = require('fs');

const assetsDir = path.join(__dirname, '..', 'assets');

async function main() {
  let sharp;
  try {
    sharp = require('sharp');
  } catch (e) {
    console.error('Install sharp: npm install sharp --save-dev');
    process.exit(1);
  }

  const jobs = [
    { in: 'icon.svg', out: 'icon.png', w: 1024, h: 1024 },
    { in: 'adaptive-icon.svg', out: 'adaptive-icon.png', w: 1024, h: 1024 },
    { in: 'splash.svg', out: 'splash.png', w: 1284, h: 2778 },
    { in: 'favicon.svg', out: 'favicon.png', w: 64, h: 64 },
  ];

  for (const { in: input, out, w, h } of jobs) {
    const inPath = path.join(assetsDir, input);
    if (!fs.existsSync(inPath)) {
      console.error('Missing:', inPath);
      process.exit(1);
    }
    const outPath = path.join(assetsDir, out);
    await sharp(inPath).resize(w, h, { fit: 'fill' }).png({ compressionLevel: 9 }).toFile(outPath);
    console.log('Wrote', outPath, `(${w}×${h})`);
  }
  console.log('\nDone. app.json already points at these PNG paths.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
