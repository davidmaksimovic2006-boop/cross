import {continueRender, delayRender, staticFile} from 'remotion';

const fonts: [string, string, string][] = [
  ['Rubik', 'rubik-latin-700-normal.woff', '700'],
  ['Rubik', 'rubik-latin-800-normal.woff', '800'],
  ['Rubik', 'rubik-latin-900-normal.woff', '900'],
  ['Lora', 'lora-latin-600-normal.woff', '600'],
  ['LoraItalic', 'lora-latin-600-italic.woff', '600'],
  ['Baloo', 'baloo-2-latin-800-normal.woff', '800'],
];

let loaded = false;
export const ensureFonts = () => {
  if (loaded || typeof document === 'undefined') return;
  loaded = true;
  const h = delayRender('fonts');
  Promise.all(
    fonts.map(([family, file, weight]) => {
      const f = new FontFace(family, `url(${staticFile('fonts/' + file)})`, {weight});
      document.fonts.add(f);
      return f.load();
    }),
  ).then(() => continueRender(h));
};
