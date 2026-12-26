// Imita o login e o banco do Firebase. Não aplica as regras de firestore.rules: isso é testado à parte.
// Usado nos testes e em "npm run demo", que guarda tudo só neste navegador.
import { withFriendlyErrors } from '../src/cloud/errors.js';

export function fakeCloud({ docs = new Map(), logins = new Map(), changed = () => {} } = {}) {
  const copy = value => (value === undefined ? null : structuredClone(value));
  const fail = code => { throw Object.assign(new Error(code), { code }); };
  const mix = (old, extra) => { const result = { ...old }; for (const [key, value] of Object.entries(extra)) result[key] = value && typeof value === 'object' && !Array.isArray(value) ? mix(old?.[key], value) : value; return result; };
  function write(changes) {
    for (const { update } of changes) if (update && !docs.has(update)) fail('not-found'); // tudo ou nada
    for (const { set, merge, update, delete: remove, data } of changes) {
      if (set) docs.set(set, copy(data));
      if (merge) docs.set(merge, copy(mix(docs.get(merge), data)));
      if (update) docs.set(update, { ...docs.get(update), ...copy(data) });
      if (remove) docs.delete(remove);
    }
    changed();
  }
  const db = withFriendlyErrors({
    get: async path => copy(docs.get(path)),
    list: async (path, filter) => [...docs].filter(([key, data]) => key.startsWith(`${path}/`) && !key.slice(path.length + 1).includes('/') && (!filter || data[filter[0]] === filter[1])).map(([key, data]) => ({ id: key.slice(path.length + 1), ...copy(data) })),
    commit: async changes => write(changes),
    commitIf: async (path, expected, changes) => { if (!expected(copy(docs.get(path)))) return false; write(changes); return true; },
  });
  const create = (email, password) => { if (logins.has(email)) fail('auth/email-already-in-use'); logins.set(email, { uid: `uid-${logins.size + 1}`, password }); changed(); return logins.get(email).uid; };
  // Cada chamada é um navegador diferente no mesmo banco.
  function browser({ email = null, remember = () => {} } = {}) {
    const enter = next => { email = next; remember(next); };
    return { db, auth: withFriendlyErrors({
      current: async () => logins.get(email)?.uid ?? null,
      async signIn(next, password) { if (logins.get(next)?.password !== password) fail('auth/invalid-credential'); enter(next); },
      async signUp(next, password) { const uid = create(next, password); enter(next); return uid; },
      createOther: async (next, password) => create(next, password),
      async changePassword(current, password) { if (logins.get(email).password !== current) throw Object.assign(new Error('A senha atual está errada.'), { status: 403 }); logins.get(email).password = password; changed(); },
      signOut: async () => enter(null),
    }) };
  }
  return { docs, logins, browser };
}
