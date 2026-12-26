// npm run stills   (after npm run build, then build again)
// Photographs each beat without its text or the painted name. The still version of the page shows these.
import fs from 'node:fs';
import { at, launch, open, serve } from './browser.mjs';

const BEATS = { hero: 0, platform: 0.18, databank: 0.43, outage: 0.57, safety: 0.735, devlens: 0.9, contact: 1 };
const { url, close } = await serve();
const browser = await launch();

// Playwright cannot save webp, so the page's own encoder does it
const webp = (page, png) =>
  page.evaluate(async (png) => {
    const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
    const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height });
    canvas.getContext('2d').drawImage(image, 0, 0);
    return canvas.toDataURL('image/webp', 0.82).split(',')[1];
  }, png.toString('base64'));

await Promise.all(
  Object.entries({
    wide: { viewport: { width: 1600, height: 1000 } },
    tall: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 },
  }).map(async ([name, options]) => {
    const page = await open(browser, `${url}?blank&full`, options);
    await page.addStyleTag({ content: 'main { visibility: hidden } .beat { display: none !important }' });
    for (const [beat, p] of Object.entries(BEATS)) {
      await at(page, p);
      const image = await webp(page, await page.screenshot());
      fs.writeFileSync(`public/stills/${beat}-${name}.webp`, Buffer.from(image, 'base64'));
    }
  }),
);
await browser.close();
await close();
process.exit(0);
