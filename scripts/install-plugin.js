// Instala o plugin do CodeGator no Roblox Studio deste computador.
// Uso: npm run install-plugin
import { mkdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { firebaseConfig } from '../src/cloud/config.js';
import { pluginSource } from './build.js';

const folder = process.platform === 'win32' ? join(process.env.LOCALAPPDATA, 'Roblox', 'Plugins') : join(homedir(), 'Documents', 'Roblox', 'Plugins');
try {
  if (!firebaseConfig.projectId) throw new Error('preencha antes src/cloud/config.js com os dados do Firebase.');
  const source = pluginSource();
  mkdirSync(folder, { recursive: true });
  writeFileSync(join(folder, 'CodeGator.lua'), source);
  console.log(`Plugin instalado em ${folder}\nFeche e abra o Roblox Studio. Ele aparece na aba Plugins.`);
} catch (error) {
  console.error(`Não consegui instalar: ${error.message}`);
  process.exitCode = 1;
}
