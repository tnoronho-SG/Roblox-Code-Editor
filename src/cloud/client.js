// Porta de entrada das telas para o Firebase: send('GET', 'tutorials').
import { configured, connect } from './firebase.js';
import { createSchool } from './school.js';

let handle = null;
export async function send(method, path, body) {
  if (!configured) throw Object.assign(new Error('Falta ligar o site ao Firebase: preencha src/cloud/config.js. O passo a passo está no README.'), { status: 503 });
  handle ??= createSchool(connect());
  return handle(method, path, body);
}
