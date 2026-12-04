import AsyncStorage from '@react-native-async-storage/async-storage';
import { Unsubscribe } from 'firebase/firestore';
import { create } from 'zustand';

import {
  atualizarIniciativasMesa,
  atualizarLootMesa,
  atualizarPistasMesa,
  atualizarSussurrosMesa,
  coletarLootTransacional,
  DadosMesa,
  definirMestreMesa,
  IniciativaItem,
  LootMesaItem,
  ouvirMesa,
  PistaMesaItem,
  registrarRolagemNaMesa,
  SussurroMesaItem,
} from '@/services/mesa';
import { dispararEfeitoDado } from '@/utils/efeitosDados';

import { useAuthStore } from './useAuthStore';
import { useFichasListStore } from './useFichasListStore';
import { useFichaStore } from './useFichaStore';

export type ModoRolagem = 'normal' | 'vantagem' | 'desvantagem';

export interface ResultadoRolagem {
  id: string;
  titulo: string;
  formula: string;
  dados: number[];
  dadoEscolhido?: number;
  bonus: number;
  total: number;
  modo: ModoRolagem;
  critico: 'sucesso' | 'falha' | null;
  danoFormula?: string;
  tipoDano?: string;
  ehTesteD20: boolean;
  oculta?: boolean;
  timestamp: number;
}

const EFEITOS_KEY = 'dice:efeitos-ativos';

interface DiceState {
  ultima: ResultadoRolagem | null;
  historico: ResultadoRolagem[];
  bandejaAberta: boolean;
  alertaConcentracao: { dano: number; cd: number; magia: string } | null;
  efeitosAtivos: boolean;
  rolagemOculta: boolean;
  fichaAtivaMesaId: string | null;
  codigoMesa: string | null;
  dadosMesa: DadosMesa | null;
  toggleEfeitos: () => void;
  setRolagemOculta: (v: boolean) => void;
  setFichaAtivaMesaId: (id: string | null) => void;
  conectarMesa: (codigo: string, mestreInicial?: { uid: string; nome: string } | null) => void;
  definirMestreSala: (mestre: { uid: string; nome: string } | null) => Promise<void>;
  desconectarMesa: () => void;
  limparSessaoDados: () => void;
  adicionarIniciativaManual: (
    nome: string,
    valor: number,
    opcoesMonstro?: { ehMonstro?: boolean; pvTotal?: number; ca?: number },
  ) => Promise<void>;
  adicionarLoteIniciativaMesa: (
    itens: { nome: string; valor: number; ehMonstro?: boolean; pvTotal?: number; ca?: number }[],
  ) => Promise<void>;
  alterarPvIniciativaMesa: (id: string, delta: number) => Promise<void>;
  removerIniciativaMesa: (id: string) => Promise<void>;
  avancarTurnoMesa: () => Promise<void>;
  limparIniciativasMesa: () => Promise<void>;
  adicionarLootNaMesa: (novo: Omit<LootMesaItem, 'id' | 'criadoEm'>) => Promise<void>;
  adicionarLoteLootMesa: (novos: Omit<LootMesaItem, 'id' | 'criadoEm'>[]) => Promise<void>;
  marcarLootColetado: (lootId: string, personagemNome: string) => Promise<void>;
  limparLootColetados: () => Promise<void>;
  adicionarPistaNaMesa: (nova: Omit<PistaMesaItem, 'id' | 'criadoEm'>) => Promise<void>;
  alternarRevelacaoPistaMesa: (pistaId: string) => Promise<void>;
  removerPistaMesa: (pistaId: string) => Promise<void>;
  enviarSussurroMesa: (novo: Omit<SussurroMesaItem, 'id' | 'criadoEm'>) => Promise<void>;
  removerSussurroMesa: (sussurroId: string) => Promise<void>;
  rolarD20: (
    titulo: string,
    bonus: number,
    modo?: ModoRolagem,
    opcoes?: { danoFormula?: string; tipoDano?: string; nomePersonagem?: string },
  ) => ResultadoRolagem;
  rolarFormula: (titulo: string, formula: string, criticoDobrarDados?: boolean) => ResultadoRolagem;
  fecharBanner: () => void;
  setBandejaAberta: (v: boolean) => void;
  dispararAlertaConcentracao: (dano: number, magia: string) => void;
  limparAlertaConcentracao: () => void;
}

const rollDie = (faces: number) => 1 + Math.floor(Math.random() * faces);
let unsubMesa: Unsubscribe | null = null;

export const useDiceStore = create<DiceState>((set, get) => {
  void AsyncStorage.getItem(EFEITOS_KEY)
    .then((v) => {
      if (v === '0') set({ efeitosAtivos: false });
    })
    .catch(() => {});

  const obterNomePersonagem = (override?: string) => {
    if (override) return override;
    const fichaAberta = useFichaStore.getState().ficha;
    if (fichaAberta?.titulo) return fichaAberta.titulo;
    const idMesa = get().fichaAtivaMesaId;
    if (idMesa) {
      const daLista = useFichasListStore.getState().minhas.find((f) => f.id === idMesa);
      if (daLista?.titulo) return daLista.titulo;
    }
    return 'Mestre';
  };

  const enviarParaMesa = (res: ResultadoRolagem, overrideNome?: string) => {
    if (res.oculta) return;
    const codigo = get().codigoMesa;
    if (!codigo) return;
    const personagem = obterNomePersonagem(overrideNome);
    void registrarRolagemNaMesa(
      codigo,
      {
        id: res.id,
        personagem,
        titulo: res.titulo,
        formula: res.formula,
        total: res.total,
        critico: res.critico,
        timestamp: res.timestamp,
      },
      res.titulo.toLowerCase().includes('iniciativa'),
    );
  };

  return {
    ultima: null,
    historico: [],
    bandejaAberta: false,
    alertaConcentracao: null,
    efeitosAtivos: true,
    rolagemOculta: false,
    fichaAtivaMesaId: null,
    codigoMesa: null,
    dadosMesa: null,

    toggleEfeitos: () => {
      const prox = !get().efeitosAtivos;
      set({ efeitosAtivos: prox });
      void AsyncStorage.setItem(EFEITOS_KEY, prox ? '1' : '0').catch(() => {});
    },

    setRolagemOculta: (v) => set({ rolagemOculta: v }),

    setFichaAtivaMesaId: (id) => set({ fichaAtivaMesaId: id }),

    conectarMesa: (codigoRaw, mestreInicial = null) => {
      const codigo = codigoRaw.trim().toUpperCase();
      if (!codigo) return;
      unsubMesa?.();
      set({ codigoMesa: codigo });
      unsubMesa = ouvirMesa(
        codigo,
        (dadosMesa) => {
          const meuUid = useAuthStore.getState().user?.uid;
          const souMestre = !!dadosMesa.mestreUid && dadosMesa.mestreUid === meuUid;
          set((atual) => ({
            dadosMesa,
            rolagemOculta: souMestre ? atual.rolagemOculta : false,
          }));
        },
        undefined,
        mestreInicial,
      );
    },

    definirMestreSala: async (mestre) => {
      const { codigoMesa } = get();
      if (!codigoMesa) return;
      await definirMestreMesa(codigoMesa, mestre);
      if (!mestre) set({ rolagemOculta: false });
    },

    desconectarMesa: () => {
      unsubMesa?.();
      unsubMesa = null;
      set({ codigoMesa: null, dadosMesa: null, rolagemOculta: false });
    },

    limparSessaoDados: () => {
      unsubMesa?.();
      unsubMesa = null;
      set({
        ultima: null,
        historico: [],
        bandejaAberta: false,
        alertaConcentracao: null,
        rolagemOculta: false,
        fichaAtivaMesaId: null,
        codigoMesa: null,
        dadosMesa: null,
      });
    },

    adicionarIniciativaManual: async (nome, valor, opcoesMonstro) => {
      const { codigoMesa, dadosMesa } = get();
      if (!codigoMesa || !dadosMesa || !nome.trim()) return;
      const pvTotal = opcoesMonstro?.pvTotal;
      const novo: IniciativaItem = {
        id: Math.random().toString(36).slice(2, 9),
        nome: nome.trim(),
        valor,
        ...(opcoesMonstro?.ehMonstro ? { ehMonstro: true } : {}),
        ...(pvTotal !== undefined ? { pvTotal, pvAtual: pvTotal } : {}),
        ...(opcoesMonstro?.ca !== undefined ? { ca: opcoesMonstro.ca } : {}),
      };
      const idAtivo = dadosMesa.iniciativas[dadosMesa.turnoIdx]?.id;
      const ordenadas = [...dadosMesa.iniciativas, novo].sort((a, b) => b.valor - a.valor);
      const novoTurno = idAtivo
        ? Math.max(0, ordenadas.findIndex((i) => i.id === idAtivo))
        : dadosMesa.turnoIdx;
      await atualizarIniciativasMesa(codigoMesa, ordenadas, novoTurno);
    },

    adicionarLoteIniciativaMesa: async (itens) => {
      const { codigoMesa, dadosMesa } = get();
      if (!codigoMesa || !dadosMesa || itens.length === 0) return;
      const novos: IniciativaItem[] = itens.map((it) => ({
        id: Math.random().toString(36).slice(2, 9),
        nome: it.nome.trim(),
        valor: it.valor,
        ...(it.ehMonstro ? { ehMonstro: true } : {}),
        ...(it.pvTotal !== undefined ? { pvTotal: it.pvTotal, pvAtual: it.pvTotal } : {}),
        ...(it.ca !== undefined ? { ca: it.ca } : {}),
      }));
      const idAtivo = dadosMesa.iniciativas[dadosMesa.turnoIdx]?.id;
      const ordenadas = [...dadosMesa.iniciativas, ...novos].sort((a, b) => b.valor - a.valor);
      const novoTurno = idAtivo
        ? Math.max(0, ordenadas.findIndex((i) => i.id === idAtivo))
        : dadosMesa.turnoIdx;
      await atualizarIniciativasMesa(codigoMesa, ordenadas, novoTurno);
    },

    alterarPvIniciativaMesa: async (id, delta) => {
      const { codigoMesa, dadosMesa } = get();
      if (!codigoMesa || !dadosMesa) return;
      const novas = dadosMesa.iniciativas.map((item) => {
        if (item.id !== id || item.pvTotal === undefined) return item;
        const atual = item.pvAtual ?? item.pvTotal;
        const prox = Math.max(0, Math.min(item.pvTotal, atual + delta));
        return { ...item, pvAtual: prox };
      });
      await atualizarIniciativasMesa(codigoMesa, novas, dadosMesa.turnoIdx);
    },

    removerIniciativaMesa: async (id) => {
      const { codigoMesa, dadosMesa } = get();
      if (!codigoMesa || !dadosMesa) return;
      const idxRemovido = dadosMesa.iniciativas.findIndex((i) => i.id === id);
      const novas = dadosMesa.iniciativas.filter((i) => i.id !== id);
      let novoTurno = dadosMesa.turnoIdx;
      if (novas.length === 0) {
        novoTurno = 0;
      } else if (idxRemovido >= 0 && idxRemovido < dadosMesa.turnoIdx) {
        novoTurno = Math.max(0, dadosMesa.turnoIdx - 1);
      } else if (novoTurno >= novas.length) {
        novoTurno = 0;
      }
      await atualizarIniciativasMesa(codigoMesa, novas, novoTurno);
    },

    avancarTurnoMesa: async () => {
      const { codigoMesa, dadosMesa } = get();
      if (!codigoMesa || !dadosMesa || dadosMesa.iniciativas.length === 0) return;
      const prox = (dadosMesa.turnoIdx + 1) % dadosMesa.iniciativas.length;
      await atualizarIniciativasMesa(codigoMesa, dadosMesa.iniciativas, prox);
    },

    limparIniciativasMesa: async () => {
      const { codigoMesa } = get();
      if (!codigoMesa) return;
      await atualizarIniciativasMesa(codigoMesa, [], 0);
    },

    adicionarLootNaMesa: async (novo) => {
      const { codigoMesa, dadosMesa } = get();
      if (!codigoMesa || !dadosMesa) return;
      const item: LootMesaItem = {
        ...novo,
        id: Math.random().toString(36).slice(2, 9),
        criadoEm: Date.now(),
      };
      await atualizarLootMesa(codigoMesa, [item, ...(dadosMesa.loot ?? [])]);
    },

    adicionarLoteLootMesa: async (novos) => {
      const { codigoMesa, dadosMesa } = get();
      if (!codigoMesa || !dadosMesa || novos.length === 0) return;
      const agora = Date.now();
      const criados: LootMesaItem[] = novos.map((n, idx) => ({
        ...n,
        id: Math.random().toString(36).slice(2, 9),
        criadoEm: agora + idx,
      }));
      await atualizarLootMesa(codigoMesa, [...criados, ...(dadosMesa.loot ?? [])]);
    },

    marcarLootColetado: async (lootId, personagemNome) => {
      const { codigoMesa } = get();
      if (!codigoMesa) return;
      await coletarLootTransacional(codigoMesa, lootId, personagemNome);
    },

    limparLootColetados: async () => {
      const { codigoMesa, dadosMesa } = get();
      if (!codigoMesa || !dadosMesa) return;
      const lista = (dadosMesa.loot ?? []).filter((l) => !l.coletadoPor);
      await atualizarLootMesa(codigoMesa, lista);
    },

    adicionarPistaNaMesa: async (nova) => {
      const { codigoMesa, dadosMesa } = get();
      if (!codigoMesa || !dadosMesa || !nova.titulo.trim()) return;
      const item: PistaMesaItem = {
        ...nova,
        titulo: nova.titulo.trim(),
        texto: nova.texto.trim(),
        id: Math.random().toString(36).slice(2, 9),
        criadoEm: Date.now(),
      };
      await atualizarPistasMesa(codigoMesa, [item, ...(dadosMesa.pistas ?? [])]);
    },

    alternarRevelacaoPistaMesa: async (pistaId) => {
      const { codigoMesa, dadosMesa } = get();
      if (!codigoMesa || !dadosMesa) return;
      const novas = (dadosMesa.pistas ?? []).map((p) =>
        p.id === pistaId ? { ...p, revelada: !p.revelada } : p,
      );
      await atualizarPistasMesa(codigoMesa, novas);
    },

    removerPistaMesa: async (pistaId) => {
      const { codigoMesa, dadosMesa } = get();
      if (!codigoMesa || !dadosMesa) return;
      const novas = (dadosMesa.pistas ?? []).filter((p) => p.id !== pistaId);
      await atualizarPistasMesa(codigoMesa, novas);
    },

    enviarSussurroMesa: async (novo) => {
      const { codigoMesa, dadosMesa } = get();
      if (!codigoMesa || !dadosMesa || !novo.texto.trim() || !novo.paraNome.trim()) return;
      const item: SussurroMesaItem = {
        id: Math.random().toString(36).slice(2, 9),
        ...(novo.paraUid ? { paraUid: novo.paraUid } : {}),
        paraNome: novo.paraNome.trim(),
        remetenteNome: novo.remetenteNome.trim() || 'Mestre',
        texto: novo.texto.trim(),
        criadoEm: Date.now(),
      };
      await atualizarSussurrosMesa(codigoMesa, [item, ...(dadosMesa.sussurros ?? [])]);
    },

    removerSussurroMesa: async (sussurroId) => {
      const { codigoMesa, dadosMesa } = get();
      if (!codigoMesa || !dadosMesa) return;
      const novos = (dadosMesa.sussurros ?? []).filter((s) => s.id !== sussurroId);
      await atualizarSussurrosMesa(codigoMesa, novos);
    },

    rolarD20: (titulo, bonus, modo = 'normal', opcoes) => {
      const d1 = rollDie(20);
      const d2 = rollDie(20);
      const dados = modo === 'normal' ? [d1] : [d1, d2];
      const dadoEscolhido =
        modo === 'vantagem' ? Math.max(d1, d2) : modo === 'desvantagem' ? Math.min(d1, d2) : d1;
      const total = dadoEscolhido + bonus;
      const critico = dadoEscolhido === 20 ? 'sucesso' : dadoEscolhido === 1 ? 'falha' : null;
      const sinal = bonus >= 0 ? `+${bonus}` : `${bonus}`;
      const oculta = get().rolagemOculta;
      const res: ResultadoRolagem = {
        id: Math.random().toString(36).slice(2, 9),
        titulo,
        formula: `${modo === 'normal' ? '1d20' : '2d20'}${sinal}`,
        dados,
        dadoEscolhido,
        bonus,
        total,
        modo,
        critico,
        danoFormula: opcoes?.danoFormula,
        tipoDano: opcoes?.tipoDano,
        ehTesteD20: true,
        oculta,
        timestamp: Date.now(),
      };
      dispararEfeitoDado(critico, get().efeitosAtivos);
      set({ ultima: res, historico: [res, ...get().historico].slice(0, 20) });
      enviarParaMesa(res, opcoes?.nomePersonagem);
      return res;
    },

    rolarFormula: (titulo, formulaRaw, criticoDobrarDados = false) => {
      const limpa = formulaRaw.replace(/\s+/g, '').toLowerCase();
      const match = limpa.match(/^(\d*)d(\d+)([+-]\d+)?$/);
      let qtd = match ? Math.max(1, parseInt(match[1] || '1', 10)) : 1;
      const faces = match ? Math.max(2, parseInt(match[2], 10)) : 6;
      const bonus = match && match[3] ? parseInt(match[3], 10) : 0;

      if (criticoDobrarDados) qtd *= 2;

      const dados = Array.from({ length: Math.min(qtd, 50) }, () => rollDie(faces));
      const somaDados = dados.reduce((acc, n) => acc + n, 0);
      const total = somaDados + bonus;
      const sinal = bonus > 0 ? `+${bonus}` : bonus < 0 ? `${bonus}` : '';
      const oculta = get().rolagemOculta;
      const res: ResultadoRolagem = {
        id: Math.random().toString(36).slice(2, 9),
        titulo,
        formula: `${qtd}d${faces}${sinal}`,
        dados,
        bonus,
        total,
        modo: 'normal',
        critico: null,
        ehTesteD20: false,
        oculta,
        timestamp: Date.now(),
      };
      dispararEfeitoDado(null, get().efeitosAtivos);
      set({ ultima: res, historico: [res, ...get().historico].slice(0, 20) });
      enviarParaMesa(res);
      return res;
    },

    fecharBanner: () => set({ ultima: null }),
    setBandejaAberta: (v) => set({ bandejaAberta: v }),

    dispararAlertaConcentracao: (dano, magia) => {
      const cd = Math.max(10, Math.floor(dano / 2));
      set({ alertaConcentracao: { dano, cd, magia } });
    },

    limparAlertaConcentracao: () => set({ alertaConcentracao: null }),
  };
});
