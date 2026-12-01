import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
} from 'firebase/firestore';

import { Ficha } from '@/types/ficha';

import { db } from './firebase';

export interface AcervoPersonagem {
  id: string;
  titulo: string;
  autorUid: string;
  autorNome: string;
  raca: string;
  classe: string;
  subclasse: string;
  nivel: number;
  descricao: string;
  fichaJson: string;
  criadoEm: number;
}

const COL_ACERVO = 'acervo';

/**
 * Gera uma copia limpa da ficha (sem e-mail privado, notas pessoais de sessao ou compartilhamentos)
 * pronta para o Acervo publico da comunidade.
 */
export function prepararJsonParaAcervo(ficha: Ficha): string {
  const copia: Partial<Ficha> = {
    ...ficha,
    diario: [],
    publica: false,
    sharedWithEmails: [],
    ownerEmail: '',
  };
  delete copia.id;
  delete copia.ownerId;
  return JSON.stringify(copia);
}

/** Lista os personagens mais recentes publicados pela comunidade no Acervo. */
export async function listarAcervo(maxItens = 50): Promise<AcervoPersonagem[]> {
  const q = query(collection(db, COL_ACERVO), orderBy('criadoEm', 'desc'), limit(maxItens));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({
    id: d.id,
    ...(d.data() as Omit<AcervoPersonagem, 'id'>),
  }));
}

/** Publica uma copia limpa da ficha no Acervo da Comunidade. */
export async function publicarNoAcervo(params: {
  ficha: Ficha;
  autorUid: string;
  autorNome: string;
  descricao: string;
}): Promise<string> {
  const { ficha, autorUid, autorNome, descricao } = params;
  const fichaJson = prepararJsonParaAcervo(ficha);
  if (fichaJson.length > 250_000) {
    throw new Error('A ficha está muito grande para o acervo. Remova imagens pesadas antes de publicar.');
  }
  const payload: Omit<AcervoPersonagem, 'id'> = {
    titulo: (ficha.titulo || 'Herói sem Nome').trim().slice(0, 60),
    autorUid,
    autorNome: (autorNome || 'Aventureiro').trim().slice(0, 40),
    raca: ficha.raca || '',
    classe: ficha.classe || '',
    subclasse: ficha.subclasse || '',
    nivel: ficha.nivel || 1,
    descricao: descricao.trim().slice(0, 220),
    fichaJson,
    criadoEm: Date.now(),
  };
  const ref = await addDoc(collection(db, COL_ACERVO), payload);
  return ref.id;
}

/** Remove uma ficha publicada pelo proprio autor no Acervo. */
export async function removerDoAcervo(id: string): Promise<void> {
  await deleteDoc(doc(db, COL_ACERVO, id));
}
