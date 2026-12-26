// Liga o site ao Firebase. Os testes trocam este arquivo por um banco simulado.
import { deleteApp, initializeApp } from 'firebase/app';
import { browserLocalPersistence, createUserWithEmailAndPassword, EmailAuthProvider, initializeAuth, inMemoryPersistence, reauthenticateWithCredential, signInWithEmailAndPassword, signOut, updatePassword } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore/lite';
import { firebaseConfig } from './config.js';
import { openDatabase } from './database.js';
import { withFriendlyErrors } from './errors.js';

const SESSION_HOURS = 12; // no laboratório, o próximo aluno não encontra a conta do anterior aberta
const ENTERED = 'codegator:entrou';

export const configured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

export function connect() {
  const app = initializeApp(firebaseConfig);
  const session = initializeAuth(app, { persistence: browserLocalPersistence });
  const enter = () => { try { localStorage.setItem(ENTERED, Date.now()); } catch { /* sem armazenamento */ } };
  const isFresh = () => { try { return Date.now() - Number(localStorage.getItem(ENTERED)) < SESSION_HOURS * 3600_000; } catch { return true; } };

  const auth = withFriendlyErrors({
    async current() {
      await session.authStateReady();
      if (session.currentUser && !isFresh()) await signOut(session);
      return session.currentUser?.uid ?? null;
    },
    async signIn(email, password) { await signInWithEmailAndPassword(session, email, password); enter(); },
    async signUp(email, password) { const { user } = await createUserWithEmailAndPassword(session, email, password); enter(); return user.uid; },
    // Um segundo app cria o login de outra pessoa sem tirar o admin da conta dele.
    async createOther(email, password) {
      const other = initializeApp(firebaseConfig, `cadastro-${crypto.randomUUID()}`);
      try { return (await createUserWithEmailAndPassword(initializeAuth(other, { persistence: inMemoryPersistence }), email, password)).user.uid; } finally { await deleteApp(other); }
    },
    async changePassword(current, password) {
      const user = session.currentUser;
      try { await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, current)); } catch (error) {
        if (/invalid-credential|wrong-password|invalid-login/.test(error.code)) throw Object.assign(new Error('A senha atual está errada.'), { status: 403 });
        throw error;
      }
      await updatePassword(user, password);
    },
    signOut: () => signOut(session),
  });

  return { auth, db: openDatabase(getFirestore(app)) };
}
