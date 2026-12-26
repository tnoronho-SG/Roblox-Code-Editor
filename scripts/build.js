// Monta o site em dist/. Uso: npm run build
import { build } from 'esbuild';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { firebaseConfig } from '../src/cloud/config.js';

export const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const at = path => resolve(projectRoot, path);

// O plugin já sai com o projeto do Firebase onde deve procurar os scripts.
export function pluginSource(projectId = firebaseConfig.projectId) {
  if (projectId && !/^[a-z0-9-]+$/.test(projectId)) throw new Error('projectId inválido em src/cloud/config.js');
  return readFileSync(at('studio-plugin/CodeGator.lua'), 'utf8').replace('local PROJECT = ""', `local PROJECT = "${projectId}"`);
}

export function writeExtras() {
  mkdirSync(at('dist'), { recursive: true });
  writeFileSync(at('dist/CodeGator.lua'), pluginSource());
  writeFileSync(at('dist/memes.json'), JSON.stringify(readdirSync(at('memes')).filter(file => /\.(mp3|wav|ogg|m4a|aac|webm)$/i.test(file))));
}

const demoPlugin = { name: 'demo', setup(setup) { setup.onResolve({ filter: /^\.\/firebase\.js$/ }, () => ({ path: at('tests/demoFirebase.js') })); } };
export const options = (demo = false) => ({
  entryPoints: { app: at('app.js'), ...Object.fromEntries(['entrar', 'senha', 'painel', 'aula'].map(page => [page, at(`pages/${page}.js`)])) },
  bundle: true, splitting: true, minify: !demo, format: 'esm', platform: 'browser', target: 'es2022', outdir: at('dist'),
  plugins: demo ? [demoPlugin] : [],
});

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await build(options());
  writeExtras();
  if (!firebaseConfig.projectId) console.warn('Atenção: src/cloud/config.js está vazio. O site vai abrir pedindo para ligar o Firebase.');
}
