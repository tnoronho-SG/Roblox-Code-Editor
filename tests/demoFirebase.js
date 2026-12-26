// Troca o Firebase por um banco dentro do navegador, só em "npm run demo".
import { fakeCloud } from './fakeFirebase.js';

export const configured = true;
const KEY = 'codegator:demo';
export function connect() {
  const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}');
  const cloud = fakeCloud({ docs: new Map(saved.docs), logins: new Map(saved.logins), changed: () => localStorage.setItem(KEY, JSON.stringify({ docs: [...cloud.docs], logins: [...cloud.logins] })) });
  return cloud.browser({ email: localStorage.getItem(`${KEY}:quem`), remember: email => (email ? localStorage.setItem(`${KEY}:quem`, email) : localStorage.removeItem(`${KEY}:quem`)) });
}
