// Testa firestore.rules no simulador do Google, neste computador: npm run test-rules
// Precisa da pasta ~/simulador-firebase com firestore.jar e java/. O banco de verdade não é usado.
import { spawn } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const folder = process.env.FIREBASE_SIMULATOR ?? join(homedir(), 'simulador-firebase');
const PORT = '8791';
if (!existsSync(join(folder, 'firestore.jar'))) { console.error(`Não achei o simulador em ${folder}. Veja o README.`); process.exit(1); }
const java = join(folder, 'java', readdirSync(join(folder, 'java'))[0], 'bin', 'java');
// Em inglês: com o Windows em português, o simulador não acha as próprias mensagens e falha.
const simulator = spawn(java, ['-Duser.language=en', '-Duser.country=US', '-Xmx512m', '-jar', join(folder, 'firestore.jar'), '--host', '127.0.0.1', '--port', PORT, '--rules', 'firestore.rules'], { stdio: ['ignore', 'pipe', 'pipe'] });
let log = '';
for (const stream of [simulator.stdout, simulator.stderr]) stream.on('data', data => { log += data; });
const finish = code => { simulator.kill(); process.exit(code); };
const isReady = () => fetch(`http://127.0.0.1:${PORT}/`).then(() => true, () => false);
for (let left = 60; !(await isReady()); left -= 1) {
  if (!left || simulator.exitCode !== null) { console.error(`O simulador não ligou.\n${log}`); finish(1); }
  await new Promise(done => setTimeout(done, 500));
}
spawn(process.execPath, ['--test', 'tests/rules.test.js'], { stdio: 'inherit', env: { ...process.env, RULES_PORT: PORT } })
  .on('exit', code => finish(code ?? 1));
