import { doc, getDoc, onSnapshot, setDoc, Unsubscribe } from 'firebase/firestore';

import { db } from './firebase';

export interface RolagemMesa {
  id: string;
  personagem: string;
  titulo: string;
  formula: string;
  total: number;
  critico: 'sucesso' | 'falha' | null;
  timestamp: number;
}

export interface IniciativaItem {
  id: string;
  nome: string;
  valor: number;
  pv?: string;
  ehMonstro?: boolean;
  pvAtual?: number;
  pvTotal?: number;
  ca?: number;
}

export interface LootMesaItem {
  id: string;
  nome: string;
  tipo: 'item' | 'moeda';
  quantidade: number;
  moeda?: 'po' | 'pp' | 'pc';
  descricao?: string;
  coletadoPor?: string;
  criadoEm: number;
}

export type CategoriaPista = 'pista' | 'npc' | 'missao' | 'local';

export interface PistaMesaItem {
  id: string;
  titulo: string;
  categoria: CategoriaPista;
  texto: string;
  revelada: boolean;
  criadoEm: number;
}

export interface DadosMesa {
  codigo: string;
  mestreUid?: string | null;
  mestreNome?: string | null;
  turnoIdx: number;
  iniciativas: IniciativaItem[];
  rolagens: RolagemMesa[];
  loot?: LootMesaItem[];
  pistas?: PistaMesaItem[];
  updatedAt: number;
}

export function estadoSaudeMonstro(pvAtual?: number, pvTotal?: number): {
  texto: string;
  nivel: 'ileso' | 'ferido' | 'critico' | 'derrotado';
} {
  if (pvTotal === undefined || pvTotal <= 0 || pvAtual === undefined) {
    return { texto: 'Ativo', nivel: 'ileso' };
  }
  if (pvAtual <= 0) return { texto: 'Derrotado', nivel: 'derrotado' };
  const razao = pvAtual / pvTotal;
  if (razao >= 0.95) return { texto: 'Ileso', nivel: 'ileso' };
  if (razao > 0.35) return { texto: 'Ferido', nivel: 'ferido' };
  return { texto: 'Gravemente ferido', nivel: 'critico' };
}

function docVazio(
  codigo: string,
  mestre?: { uid: string; nome: string } | null,
): DadosMesa {
  return {
    codigo,
    mestreUid: mestre?.uid ?? null,
    mestreNome: mestre?.nome ?? null,
    turnoIdx: 0,
    iniciativas: [],
    rolagens: [],
    loot: [],
    updatedAt: Date.now(),
  };
}

export function ouvirMesa(
  codigoRaw: string,
  cb: (dados: DadosMesa) => void,
  onError?: (e: Error) => void,
  mestreInicial?: { uid: string; nome: string } | null,
): Unsubscribe {
  const codigo = codigoRaw.trim().toUpperCase();
  const ref = doc(db, 'mesas', codigo);
  return onSnapshot(
    ref,
    (snap) => {
      if (snap.exists()) {
        const lido = snap.data() as DadosMesa;
        // Se quem clicou em "Criar Sala" abriu uma sala que estava sem Mestre, assume automaticamente
        if (mestreInicial && !lido.mestreUid) {
          const atualizado: DadosMesa = {
            ...lido,
            mestreUid: mestreInicial.uid,
            mestreNome: mestreInicial.nome,
            updatedAt: Date.now(),
          };
          void setDoc(ref, atualizado).catch(() => {});
          cb(atualizado);
          return;
        }
        cb(lido);
      } else {
        const inicial = docVazio(codigo, mestreInicial);
        void setDoc(ref, inicial).catch(() => {});
        cb(inicial);
      }
    },
    onError,
  );
}

export async function definirMestreMesa(
  codigoRaw: string,
  mestre: { uid: string; nome: string } | null,
) {
  const codigo = codigoRaw.trim().toUpperCase();
  const ref = doc(db, 'mesas', codigo);
  const snap = await getDoc(ref);
  const atual: DadosMesa = snap.exists() ? (snap.data() as DadosMesa) : docVazio(codigo);
  await setDoc(ref, {
    ...atual,
    mestreUid: mestre?.uid ?? null,
    mestreNome: mestre?.nome ?? null,
    updatedAt: Date.now(),
  });
}

export async function registrarRolagemNaMesa(
  codigoRaw: string,
  rolagem: RolagemMesa,
  ehIniciativa?: boolean,
) {
  const codigo = codigoRaw.trim().toUpperCase();
  const ref = doc(db, 'mesas', codigo);
  try {
    const snap = await getDoc(ref);
    const atual: DadosMesa = snap.exists() ? (snap.data() as DadosMesa) : docVazio(codigo);

    const rolagens = [rolagem, ...(atual.rolagens ?? [])].slice(0, 30);
    let iniciativas = [...(atual.iniciativas ?? [])];

    if (ehIniciativa) {
      const idx = iniciativas.findIndex(
        (i) => !i.ehMonstro && i.nome.toLowerCase() === rolagem.personagem.toLowerCase(),
      );
      const item: IniciativaItem = {
        id: idx >= 0 ? iniciativas[idx].id : rolagem.id,
        nome: rolagem.personagem,
        valor: rolagem.total,
      };
      if (idx >= 0) iniciativas[idx] = { ...iniciativas[idx], valor: rolagem.total };
      else iniciativas.push(item);
      iniciativas = iniciativas.sort((a, b) => b.valor - a.valor);
    }

    await setDoc(ref, { ...atual, rolagens, iniciativas, updatedAt: Date.now() });
  } catch {
    // Ignora falha silenciosamente se offline
  }
}

export async function atualizarIniciativasMesa(
  codigoRaw: string,
  iniciativas: IniciativaItem[],
  turnoIdx: number,
) {
  const codigo = codigoRaw.trim().toUpperCase();
  const ref = doc(db, 'mesas', codigo);
  const snap = await getDoc(ref);
  const atual: DadosMesa = snap.exists() ? (snap.data() as DadosMesa) : docVazio(codigo);
  const ordenadas = [...iniciativas].sort((a, b) => b.valor - a.valor);
  await setDoc(ref, {
    ...atual,
    iniciativas: ordenadas,
    turnoIdx: ordenadas.length === 0 ? 0 : Math.min(turnoIdx, ordenadas.length - 1),
    updatedAt: Date.now(),
  });
}

export async function atualizarLootMesa(codigoRaw: string, loot: LootMesaItem[]) {
  const codigo = codigoRaw.trim().toUpperCase();
  const ref = doc(db, 'mesas', codigo);
  const snap = await getDoc(ref);
  const atual: DadosMesa = snap.exists() ? (snap.data() as DadosMesa) : docVazio(codigo);
  await setDoc(ref, {
    ...atual,
    loot: loot.slice(0, 30),
    updatedAt: Date.now(),
  });
}

export async function atualizarPistasMesa(codigoRaw: string, pistas: PistaMesaItem[]) {
  const codigo = codigoRaw.trim().toUpperCase();
  const ref = doc(db, 'mesas', codigo);
  const snap = await getDoc(ref);
  const atual: DadosMesa = snap.exists() ? (snap.data() as DadosMesa) : docVazio(codigo);
  await setDoc(ref, {
    ...atual,
    pistas: pistas.slice(0, 40),
    updatedAt: Date.now(),
  });
}
