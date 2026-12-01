import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  signInAnonymously,
  signInWithEmailAndPassword,
  signOut,
  User,
} from 'firebase/auth';
import { collection, deleteDoc, doc, getDocs, query, where } from 'firebase/firestore';

import { LOCAL_GUEST_UID, useAuthStore } from '@/store/useAuthStore';
import { useDiceStore } from '@/store/useDiceStore';
import { useFichasListStore } from '@/store/useFichasListStore';
import { useFichaStore } from '@/store/useFichaStore';

import { auth, db } from './firebase';

const GUEST_STORAGE_KEY = 'auth:guest-session';

function encerrarStoresDaSessao() {
  useDiceStore.getState().limparSessaoDados();
  useFichaStore.getState().close();
  useFichasListStore.getState().stop();
}

async function limparCachesLocaisUsuario(uid: string) {
  await Promise.all([
    AsyncStorage.removeItem(GUEST_STORAGE_KEY).catch(() => {}),
    AsyncStorage.removeItem(`tutorial_visto_${uid}`).catch(() => {}),
    AsyncStorage.removeItem(`offline:minhas:v1:${uid}`).catch(() => {}),
    AsyncStorage.removeItem(`ficha5e:perfil:v1:${uid}`).catch(() => {}),
    AsyncStorage.removeItem(`ficha5e:amizades:v2:${uid}`).catch(() => {}),
  ]);
}

export const observeAuth = (cb: (u: User | null) => void) =>
  onAuthStateChanged(auth, async (u) => {
    if (u) {
      await AsyncStorage.removeItem(GUEST_STORAGE_KEY).catch(() => {});
      cb(u);
      return;
    }
    const localGuest = await AsyncStorage.getItem(GUEST_STORAGE_KEY).catch(() => null);
    if (localGuest === '1') {
      useAuthStore.getState().setLocalGuest();
    } else {
      cb(null);
    }
  });

export const signIn = (email: string, senha: string) =>
  signInWithEmailAndPassword(auth, email.trim(), senha);

export const signUp = (email: string, senha: string) =>
  createUserWithEmailAndPassword(auth, email.trim(), senha);

/** Tenta login anônimo no Firebase; se desativado no console ou offline, usa sessão local de convidado. */
export async function signInAsGuest() {
  try {
    await signInAnonymously(auth);
  } catch {
    await AsyncStorage.setItem(GUEST_STORAGE_KEY, '1').catch(() => {});
    useAuthStore.getState().setLocalGuest();
  }
}

export const resetPassword = (email: string) => sendPasswordResetEmail(auth, email.trim());

export async function logout() {
  encerrarStoresDaSessao();
  await AsyncStorage.removeItem(GUEST_STORAGE_KEY).catch(() => {});
  useAuthStore.getState().setUser(null);
  await signOut(auth).catch(() => {});
}

/**
 * Exclui todos os dados do usuário no Firestore (fichas, amizades, acervo e perfil),
 * limpa registros locais e remove a conta do Firebase Auth.
 * Reautentica ANTES de apagar qualquer documento para evitar perda parcial de dados.
 */
export async function excluirContaCompleta(senha?: string): Promise<void> {
  const storeUser = useAuthStore.getState().user;
  const current = auth.currentUser;
  const uid = current?.uid ?? storeUser?.uid;

  if (!uid) {
    throw new Error('Nenhum usuário autenticado encontrado.');
  }

  // Contas com e-mail e senha DEVEM reautenticar ANTES de apagar qualquer dado do Firestore
  if (current && !current.isAnonymous && current.email) {
    if (!senha) {
      const erroReauth = new Error('Reautenticação necessária.') as Error & { code?: string };
      erroReauth.code = 'auth/requires-recent-login';
      throw erroReauth;
    }
    const cred = EmailAuthProvider.credential(current.email, senha);
    await reauthenticateWithCredential(current, cred);
  }

  // Encerra listeners antes de remover documentos e credenciais
  encerrarStoresDaSessao();

  // Convidado local (sem Firebase Auth): limpa apenas o armazenamento local
  if (uid === LOCAL_GUEST_UID && !current) {
    await limparCachesLocaisUsuario(uid);
    useAuthStore.getState().setUser(null);
    return;
  }

  // 1. Apagar todas as fichas do usuário
  const fichasSnap = await getDocs(query(collection(db, 'fichas'), where('ownerId', '==', uid)));
  await Promise.all(fichasSnap.docs.map((d) => deleteDoc(d.ref)));

  // 2. Apagar todas as amizades/solicitações do usuário
  const amizadesSnap = await getDocs(
    query(collection(db, 'amizades'), where('uids', 'array-contains', uid)),
  );
  await Promise.all(amizadesSnap.docs.map((d) => deleteDoc(d.ref)));

  // 3. Apagar publicações do usuário no Acervo da Comunidade
  const acervoSnap = await getDocs(query(collection(db, 'acervo'), where('autorUid', '==', uid)));
  await Promise.all(acervoSnap.docs.map((d) => deleteDoc(d.ref)));

  // 4. Apagar perfil do usuário
  await deleteDoc(doc(db, 'perfis', uid)).catch(() => {});

  // 5. Limpar caches locais da conta
  await limparCachesLocaisUsuario(uid);

  // 6. Excluir conta no Firebase Auth
  if (current) {
    await deleteUser(current);
  }

  useAuthStore.getState().setUser(null);
}

export function traduzErroAuth(e: unknown): string {
  const code = (e as { code?: string })?.code ?? '';
  const map: Record<string, string> = {
    'auth/user-not-found': 'E-mail não cadastrado na plataforma.',
    'auth/invalid-credential': 'E-mail ou senha incorretos.',
    'auth/invalid-email': 'E-mail inválido.',
    'auth/wrong-password': 'Senha incorreta.',
    'auth/email-already-in-use': 'Este e-mail já está em uso.',
    'auth/weak-password': 'Senha fraca (mínimo 6 caracteres).',
    'auth/network-request-failed': 'Sem conexão com a internet.',
    'auth/too-many-requests': 'Muitas tentativas. Tente novamente mais tarde.',
    'auth/requires-recent-login': 'Por segurança, informe sua senha atual para confirmar a exclusão.',
  };
  return map[code] ?? 'Não foi possível autenticar.';
}
