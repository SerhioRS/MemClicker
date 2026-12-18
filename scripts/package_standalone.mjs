import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = resolve(process.argv[2] ?? `${root}release/memclicker-offline.html`);
const html = await readFile(resolve(root, 'index.html'), 'utf8');
const styleLinks = [...html.matchAll(/^<link rel="stylesheet" href="([^"]+)">$/gm)];
const bootstrap = '<script src="./src/bootstrap.js"></script>';
if (!styleLinks.length || !html.includes(bootstrap)) throw new Error('The HTML entry no longer matches the standalone build.');
const options = { absWorkingDir: root, bundle: true, minify: true, write: false, target: ['chrome105', 'firefox110', 'safari16.4'] };
const [script, styles] = await Promise.all([
  build({ ...options, entryPoints: ['src/main.js'], format: 'iife' }),
  build({ ...options, stdin: {
    contents: styleLinks.map(([, href]) => `@import ${JSON.stringify(href)};`).join('\n'),
    loader: 'css', resolveDir: root,
  }, loader: { '.webp': 'dataurl', '.woff2': 'dataurl' } }),
]);
const js = script.outputFiles[0].text;
const css = styles.outputFiles[0].text;
if (/<\/script/i.test(js) || /<\/style/i.test(css)) throw new Error('Unexpected HTML closing tag in the standalone bundle.');
const license = await readFile(resolve(root, 'assets/emoji-license.txt'), 'utf8');
const styledHtml = styleLinks.reduce((markup, [link], index) =>
  markup.replace(link, () => index === 0 ? `<style>\n${css}</style>` : ''), html);
const standalone = styledHtml.replace(bootstrap, () => `<script>\n${js}</script>\n<!-- Noto Color Emoji license:\n${license}\n-->`);
await mkdir(dirname(output), { recursive: true });
await writeFile(output, standalone);
console.log(output);
