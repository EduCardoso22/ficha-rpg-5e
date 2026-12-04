import { doc, onSnapshot, runTransaction, setDoc, Unsubscribe } from 'firebase/firestore';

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

export interface SussurroMesaItem {
  id: string;
  paraUid?: string;
  paraNome: string;
  remetenteNome: string;
  texto: string;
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
  sussurros?: SussurroMesaItem[];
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
  let mestrePendente = mestreInicial ?? null;

  return onSnapshot(
    ref,
    (snap) => {
      const reivindicarMestre = mestrePendente;
      mestrePendente = null;

      if (snap.exists()) {
        const lido = snap.data() as DadosMesa;
        // Se quem clicou em "Criar Sala" abriu uma sala que estava sem Mestre na entrada, assume apenas na abertura
        if (reivindicarMestre && !lido.mestreUid) {
          const atualizado: DadosMesa = {
            ...lido,
            mestreUid: reivindicarMestre.uid,
            mestreNome: reivindicarMestre.nome,
            updatedAt: Date.now(),
          };
          void setDoc(
            ref,
            {
              codigo,
              mestreUid: reivindicarMestre.uid,
              mestreNome: reivindicarMestre.nome,
              updatedAt: atualizado.updatedAt,
            },
            { merge: true },
          ).catch(() => {});
          cb(atualizado);
          return;
        }
        cb(lido);
      } else {
        const inicial = docVazio(codigo, reivindicarMestre);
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
  await setDoc(
    ref,
    {
      codigo,
      mestreUid: mestre?.uid ?? null,
      mestreNome: mestre?.nome ?? null,
      updatedAt: Date.now(),
    },
    { merge: true },
  );
}

export async function registrarRolagemNaMesa(
  codigoRaw: string,
  rolagem: RolagemMesa,
  ehIniciativa?: boolean,
) {
  const codigo = codigoRaw.trim().toUpperCase();
  const ref = doc(db, 'mesas', codigo);
  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      const atual: DadosMesa = snap.exists() ? (snap.data() as DadosMesa) : docVazio(codigo);

      const rolagens = [rolagem, ...(atual.rolagens ?? [])].slice(0, 30);
      const patch: Partial<DadosMesa> = {
        codigo,
        rolagens,
        updatedAt: Date.now(),
      };

      if (ehIniciativa) {
        const atuais = atual.iniciativas ?? [];
        const idAtivo = atuais[atual.turnoIdx ?? 0]?.id;
        let iniciativas = [...atuais];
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
        patch.iniciativas = iniciativas;
        if (idAtivo) {
          const novoIdx = iniciativas.findIndex((i) => i.id === idAtivo);
          if (novoIdx >= 0) patch.turnoIdx = novoIdx;
        }
      }

      tx.set(ref, patch, { merge: true });
    });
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
  const ordenadas = [...iniciativas].sort((a, b) => b.valor - a.valor);
  await setDoc(
    ref,
    {
      codigo,
      iniciativas: ordenadas,
      turnoIdx: ordenadas.length === 0 ? 0 : Math.min(turnoIdx, ordenadas.length - 1),
      updatedAt: Date.now(),
    },
    { merge: true },
  );
}

export async function atualizarLootMesa(codigoRaw: string, loot: LootMesaItem[]) {
  const codigo = codigoRaw.trim().toUpperCase();
  const ref = doc(db, 'mesas', codigo);
  await setDoc(
    ref,
    {
      codigo,
      loot: loot.slice(0, 30),
      updatedAt: Date.now(),
    },
    { merge: true },
  );
}

/**
 * Reserva atomicamente um item do Bau de Loot via transacao Firestore,
 * impedindo que dois jogadores recebam a mesma recompensa duplicada.
 */
export async function coletarLootTransacional(
  codigoRaw: string,
  lootId: string,
  personagemNome: string,
): Promise<LootMesaItem> {
  const codigo = codigoRaw.trim().toUpperCase();
  const ref = doc(db, 'mesas', codigo);
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) throw new Error('Sala não encontrada.');
    const atual = snap.data() as DadosMesa;
    const lista = [...(atual.loot ?? [])];
    const idx = lista.findIndex((l) => l.id === lootId);
    if (idx === -1) throw new Error('Esta recompensa não está mais no baú.');
    if (lista[idx].coletadoPor) {
      throw new Error(`Já coletado por ${lista[idx].coletadoPor}.`);
    }
    const reservado: LootMesaItem = { ...lista[idx], coletadoPor: personagemNome };
    lista[idx] = reservado;
    tx.set(ref, { loot: lista, updatedAt: Date.now() }, { merge: true });
    return reservado;
  });
}

export async function atualizarPistasMesa(codigoRaw: string, pistas: PistaMesaItem[]) {
  const codigo = codigoRaw.trim().toUpperCase();
  const ref = doc(db, 'mesas', codigo);
  await setDoc(
    ref,
    {
      codigo,
      pistas: pistas.slice(0, 40),
      updatedAt: Date.now(),
    },
    { merge: true },
  );
}

export async function atualizarSussurrosMesa(codigoRaw: string, sussurros: SussurroMesaItem[]) {
  const codigo = codigoRaw.trim().toUpperCase();
  const ref = doc(db, 'mesas', codigo);
  await setDoc(
    ref,
    {
      codigo,
      sussurros: sussurros.slice(0, 30),
      updatedAt: Date.now(),
    },
    { merge: true },
  );
}
