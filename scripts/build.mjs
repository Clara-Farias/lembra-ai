// Monta a tela do app: junta o código em www/app.js e copia as fontes para funcionar sem internet.
import { build } from 'esbuild';
import { cpSync, mkdirSync } from 'node:fs';

await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  minify: true,
  format: 'iife',
  target: ['chrome80'],
  outfile: 'www/app.js',
});

mkdirSync('www/fonts', { recursive: true });
for (const f of [
  '@fontsource/baloo-2/files/baloo-2-latin-700-normal.woff2',
  '@fontsource/baloo-2/files/baloo-2-latin-800-normal.woff2',
  '@fontsource/nunito-sans/files/nunito-sans-latin-400-normal.woff2',
  '@fontsource/nunito-sans/files/nunito-sans-latin-600-normal.woff2',
  '@fontsource/nunito-sans/files/nunito-sans-latin-700-normal.woff2',
]) cpSync('node_modules/' + f, 'www/fonts/' + f.split('/').pop());

console.log('Tela do app montada em www/');
