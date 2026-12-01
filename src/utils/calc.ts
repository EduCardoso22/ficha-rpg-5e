import { ArmaduraConfig, AtributoKey, Ficha, ItemEquipamento, PERICIAS, Slot } from '@/types/ficha';

export const modificador = (valor: number) => Math.floor((valor - 10) / 2);
export const bonusProficiencia = (nivel: number) => 2 + Math.floor((Math.max(1, nivel) - 1) / 4);
export const fmt = (n: number) => (n >= 0 ? `+${n}` : String(n));

/** Modificador do atributo + proficiência (0, 1 ou 2 = especialista) x bônus de proficiência. */
export const bonusComProf = (valorAtributo: number, nivel: number, prof: number) =>
  modificador(valorAtributo) + prof * bonusProficiencia(nivel);

export function bonusPericia(f: Ficha, key: string) {
  const p = PERICIAS.find((x) => x.key === key)!;
  const prof = f.pericias[key] ?? 0;
  return modificador(f.atributos[p.atributo]) + prof * bonusProficiencia(f.nivel);
}

export function bonusSalvaguarda(f: Ficha, a: AtributoKey) {
  return modificador(f.atributos[a]) + (f.salvaguardas[a] ? bonusProficiencia(f.nivel) : 0);
}

export const percepcaoPassiva = (f: Ficha) => 10 + bonusPericia(f, 'percepcao');
export const intuicaoPassiva = (f: Ficha) => 10 + bonusPericia(f, 'intuicao');
export const iniciativa = (f: Ficha) => modificador(f.atributos.des) + f.iniciativaExtra;

/** Calcula a Classe de Armadura automaticamente conforme armaduraConfig, ou usa o valor manual. */
export function calcularCa(params: {
  ca: number;
  atributos: Record<AtributoKey, number>;
  armaduraConfig?: ArmaduraConfig;
}): number {
  const cfg = params.armaduraConfig;
  if (!cfg || cfg.modo === 'manual') return params.ca;

  const modDes = modificador(params.atributos?.des ?? 10);
  const modCon = modificador(params.atributos?.con ?? 10);
  const modSab = modificador(params.atributos?.sab ?? 10);
  const bonusEscudo = cfg.escudo && cfg.modo !== 'monge' ? 2 : 0;
  const extra = cfg.bonusExtra || 0;

  switch (cfg.modo) {
    case 'sem_armadura':
      return 10 + modDes + bonusEscudo + extra;
    case 'armadura_arcana':
      return 13 + modDes + bonusEscudo + extra;
    case 'barbaro':
      return 10 + modDes + modCon + bonusEscudo + extra;
    case 'monge':
      return 10 + modDes + modSab + extra;
    case 'leve':
      return (cfg.baseArmadura || 11) + modDes + bonusEscudo + extra;
    case 'media':
      return (cfg.baseArmadura || 14) + Math.min(2, modDes) + bonusEscudo + extra;
    case 'pesada':
      return (cfg.baseArmadura || 16) + bonusEscudo + extra;
    default:
      return params.ca;
  }
}

/** Soma o peso total carregado em kg considerando a quantidade de cada item. */
export function calcularPesoTotalKg(itens?: ItemEquipamento[]): number {
  if (!itens || itens.length === 0) return 0;
  const soma = itens.reduce((acc, item) => {
    const pesoUnit = Number(item.peso) || 0;
    if (pesoUnit <= 0) return acc;
    const qtdNum = parseFloat(String(item.qtd ?? '1').replace(',', '.'));
    const qtd = Number.isNaN(qtdNum) || qtdNum <= 0 ? 1 : qtdNum;
    return acc + pesoUnit * qtd;
  }, 0);
  return Math.round(soma * 10) / 10;
}

export function cdMagia(f: Ficha) {
  const h = f.conjurador.habilidade;
  return h ? 8 + bonusProficiencia(f.nivel) + modificador(f.atributos[h]) : 0;
}
export function ataqueMagia(f: Ficha) {
  const h = f.conjurador.habilidade;
  return h ? bonusProficiencia(f.nivel) + modificador(f.atributos[h]) : 0;
}

export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
export const toInt = (s: string, fallback = 0) => {
  const n = parseInt(s.replace(/[^0-9-]/g, ''), 10);
  return Number.isNaN(n) ? fallback : n;
};
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

// Tabela oficial de espaços de magia por nível de conjurador pleno (1..20)
const TABELA_CONJURADOR_PLENO: number[][] = [
  [2],
  [3],
  [4, 2],
  [4, 3],
  [4, 3, 2],
  [4, 3, 3],
  [4, 3, 3, 1],
  [4, 3, 3, 2],
  [4, 3, 3, 3, 1],
  [4, 3, 3, 3, 2],
  [4, 3, 3, 3, 2, 1],
  [4, 3, 3, 3, 2, 1],
  [4, 3, 3, 3, 2, 1, 1],
  [4, 3, 3, 3, 2, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1, 1],
  [4, 3, 3, 3, 3, 1, 1, 1, 1],
  [4, 3, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 3, 2, 2, 1, 1],
];

const PLENOS = ['bard', 'cleric', 'druid', 'sorcerer', 'wizard', 'bardo', 'clérigo', 'clerigo', 'druida', 'feiticeiro', 'mago'];
const MEIOS = ['paladin', 'ranger', 'artificer', 'paladino', 'patrulheiro', 'artífice', 'artifice'];
const BRUXOS = ['warlock', 'bruxo'];

/** Calcula os espaços totais de magia para uma classe e nível segundo o D&D 5e. */
export function calcularSlotsPorClasseNivel(
  classe: string,
  nivel: number,
  atuais?: Record<string, Slot>,
): Record<string, Slot> | null {
  const c = classe.trim().toLowerCase();
  const nv = clamp(nivel, 1, 20);
  const out: Record<string, Slot> = {};
  for (let i = 1; i <= 9; i++) {
    out[String(i)] = { total: 0, usados: atuais?.[String(i)]?.usados ?? 0 };
  }

  if (BRUXOS.some((b) => c.includes(b))) {
    const nivelSlot = nv >= 9 ? 5 : Math.ceil(nv / 2);
    const qtd = nv === 1 ? 1 : nv < 11 ? 2 : nv < 17 ? 3 : 4;
    out[String(nivelSlot)].total = qtd;
    out[String(nivelSlot)].usados = Math.min(out[String(nivelSlot)].usados, qtd);
    return out;
  }

  let nivelConjurador = 0;
  if (PLENOS.some((p) => c.includes(p))) {
    nivelConjurador = nv;
  } else if (MEIOS.some((m) => c.includes(m))) {
    const isArtificer = c.includes('artific');
    if (nv < 2 && !isArtificer) return out;
    nivelConjurador = isArtificer ? Math.ceil(nv / 2) : Math.floor(nv / 2);
  } else {
    return null;
  }

  const linha = TABELA_CONJURADOR_PLENO[clamp(nivelConjurador, 1, 20) - 1] ?? [];
  for (let i = 1; i <= 9; i++) {
    const total = linha[i - 1] ?? 0;
    out[String(i)].total = total;
    out[String(i)].usados = Math.min(out[String(i)].usados, total);
  }
  return out;
}
