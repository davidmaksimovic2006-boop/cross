// Bundle once, render a list of frames as stills: node scripts/stills.mjs out/dir 10,20,30
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition, openBrowser} from '@remotion/renderer';
import path from 'node:path';
import fs from 'node:fs';
const [dir, list] = process.argv.slice(2);
fs.mkdirSync(dir, {recursive: true});
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const browser = await openBrowser('chrome', {browserExecutable: '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell', chromiumOptions: {gl: 'swangle'}});
const comp = await selectComposition({serveUrl, id: 'Main', puppeteerInstance: browser, chromiumOptions: {gl: 'swangle'}});
const frames = list.split(',').map(Number);
const t0 = Date.now();
await Promise.all([0, 1, 2, 3].map(async (k) => {
  for (let i = k; i < frames.length; i += 4) {
    await renderStill({serveUrl, composition: comp, frame: frames[i], output: path.join(dir, `f${String(frames[i]).padStart(5, '0')}.jpg`), imageFormat: 'jpeg', puppeteerInstance: browser, chromiumOptions: {gl: 'swangle'}});
  }
}));
console.log('done', frames.length, 'stills in', ((Date.now() - t0) / 1000).toFixed(1), 's');
await browser.close({silent: true});
