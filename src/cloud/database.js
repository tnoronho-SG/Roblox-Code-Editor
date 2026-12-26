// Lê e grava no Firestore. Os testes das regras usam este mesmo arquivo com o simulador do Google.
import { collection, doc, getDoc, getDocs, query, runTransaction, where, writeBatch } from 'firebase/firestore/lite';
import { withFriendlyErrors } from './errors.js';

export function openDatabase(database) {
  // Cada mudança: { set | merge | update: caminho, data } ou { delete: caminho }.
  const apply = (writer, { set, merge, update, delete: remove, data }) => {
    if (set) writer.set(doc(database, set), data);
    if (merge) writer.set(doc(database, merge), data, { merge: true });
    if (update) writer.update(doc(database, update), data);
    if (remove) writer.delete(doc(database, remove));
  };
  return withFriendlyErrors({
    async get(path) { const found = await getDoc(doc(database, path)); return found.exists() ? found.data() : null; },
    async list(path, filter) {
      const all = collection(database, path);
      return (await getDocs(filter ? query(all, where(filter[0], '==', filter[1])) : all)).docs.map(item => ({ id: item.id, ...item.data() }));
    },
    async commit(changes) { const batch = writeBatch(database); changes.forEach(change => apply(batch, change)); await batch.commit(); },
    // Só grava se o documento ainda estiver como o esperado. Devolve se gravou.
    commitIf: (path, expected, changes) => runTransaction(database, async transaction => {
      const found = await transaction.get(doc(database, path));
      if (!expected(found.exists() ? found.data() : null)) return false;
      changes.forEach(change => apply(transaction, change));
      return true;
    }),
  });
}
