import { MoedaKey, Moedas } from '@/types/ficha';

// ---------- Calculadora Oficial de Encontros D&D 5e ----------

const XP_POR_ND: Record<string, number> = {
  '0': 10,
  '1/8': 25,
  '1/4': 50,
  '1/2': 100,
  '1': 200,
  '2': 450,
  '3': 700,
  '4': 1100,
  '5': 1800,
  '6': 2300,
  '7': 2900,
  '8': 3900,
  '9': 5000,
  '10': 5900,
  '11': 7200,
  '12': 8400,
  '13': 10000,
  '14': 11500,
  '15': 13000,
  '16': 15000,
  '17': 18000,
  '18': 20000,
  '19': 22000,
  '20': 25000,
  '21': 33000,
  '22': 41000,
  '23': 50000,
  '24': 62000,
  '25': 75000,
  '26': 90000,
  '27': 105000,
  '28': 120000,
  '29': 135000,
  '30': 155000,
};

/** Limiares de XP por nivel de personagem (DMG 5e): [Facil, Medio, Dificil, Mortal] */
const LIMIARES_NIVEL: Record<number, [number, number, number, number]> = {
  1: [25, 50, 75, 100],
  2: [50, 100, 150, 200],
  3: [75, 150, 225, 400],
  4: [125, 250, 375, 500],
  5: [250, 500, 750, 1100],
  6: [300, 600, 900, 1400],
  7: [350, 750, 1100, 1700],
  8: [450, 900, 1400, 2100],
  9: [550, 1100, 1600, 2400],
  10: [600, 1200, 1900, 2800],
  11: [800, 1600, 2400, 3600],
  12: [1000, 2000, 3000, 4500],
  13: [1100, 2200, 3400, 5100],
  14: [1250, 2500, 3800, 5700],
  15: [1400, 2800, 4300, 6400],
  16: [1600, 3200, 4800, 7200],
  17: [2000, 3900, 5900, 8800],
  18: [2100, 4200, 6300, 9500],
  19: [2400, 4900, 7300, 10900],
  20: [2800, 5700, 8500, 12700],
};

export const NDS_OPCOES = ['0', '1/8', '1/4', '1/2', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '15', '17', '20'];

export function xpPorNd(cr: string): number {
  const limpo = String(cr || '0').trim();
  return XP_POR_ND[limpo] ?? 100;
}

export interface MonstroEncontro {
  id: string;
  nome: string;
  cr: string;
  pv: number;
  ca: number;
  modDes: number;
  qtd: number;
}

export interface ResultadoEncontro {
  xpBruto: number;
  xpAjustado: number;
  multiplicador: number;
  totalMonstros: number;
  dificuldade: 'Trivial' | 'Fácil' | 'Médio' | 'Difícil' | 'Mortal';
  limiares: { facil: number; medio: number; dificil: number; mortal: number };
}

export function calcularEncontro5e(
  niveisJogadores: number[],
  monstros: MonstroEncontro[],
): ResultadoEncontro {
  const niveis = niveisJogadores.length > 0 ? niveisJogadores : [1, 1, 1, 1];
  const limiares = { facil: 0, medio: 0, dificil: 0, mortal: 0 };
  for (const nv of niveis) {
    const clamped = Math.max(1, Math.min(20, Math.round(nv || 1)));
    const [f, m, d, mo] = LIMIARES_NIVEL[clamped];
    limiares.facil += f;
    limiares.medio += m;
    limiares.dificil += d;
    limiares.mortal += mo;
  }

  let xpBruto = 0;
  let totalMonstros = 0;
  for (const mon of monstros) {
    const q = Math.max(0, mon.qtd);
    xpBruto += xpPorNd(mon.cr) * q;
    totalMonstros += q;
  }

  const degraus = [0.5, 1, 1.5, 2, 2.5, 3, 4, 5];
  let idxMult = 1;
  if (totalMonstros <= 1) idxMult = 1;
  else if (totalMonstros === 2) idxMult = 2;
  else if (totalMonstros <= 6) idxMult = 3;
  else if (totalMonstros <= 10) idxMult = 4;
  else if (totalMonstros <= 14) idxMult = 5;
  else idxMult = 6;

  if (niveis.length < 3) idxMult = Math.min(degraus.length - 1, idxMult + 1);
  else if (niveis.length >= 6) idxMult = Math.max(0, idxMult - 1);

  const multiplicador = totalMonstros === 0 ? 1 : degraus[idxMult];
  const xpAjustado = Math.round(xpBruto * multiplicador);

  let dificuldade: ResultadoEncontro['dificuldade'] = 'Trivial';
  if (totalMonstros > 0) {
    if (xpAjustado >= limiares.mortal) dificuldade = 'Mortal';
    else if (xpAjustado >= limiares.dificil) dificuldade = 'Difícil';
    else if (xpAjustado >= limiares.medio) dificuldade = 'Médio';
    else if (xpAjustado >= limiares.facil) dificuldade = 'Fácil';
  }

  return { xpBruto, xpAjustado, multiplicador, totalMonstros, dificuldade, limiares };
}

// ---------- Gerador 100% Offline de NPCs, Tavernas e Ganchos ----------

const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

const NOMES_FANTASIA = [
  'Aldric', 'Bram', 'Caelum', 'Doria', 'Elara', 'Fenris', 'Garrick', 'Helena',
  'Ivor', 'Jora', 'Kael', 'Lyra', 'Marek', 'Nadia', 'Orin', 'Petra',
  'Rowan', 'Sera', 'Thorek', 'Vesper', 'Yara', 'Zoltan', 'Beren', 'Isolde',
];

const SOBRENOMES = [
  'Corvonegro', 'Pedrafunda', 'Valecinz', 'Lâminafria', 'Folhaverde', 'Solnascente',
  'Ferroforte', 'Maréalta', 'Sombrião', 'Luzprata', 'Grão-de-Ouro', 'Vento-Sul',
  'Machadovelho', 'Estrelaguia', 'Brumaviva', 'Espinhofino',
];

const RACAS_NPC = [
  'Humano', 'Elfo da Floresta', 'Anão da Colina', 'Pequenino', 'Meio-Elfo',
  'Draconato', 'Gnomo das Rochas', 'Tiferino', 'Meio-Orc', 'Golias',
];

const OCUPACOES = [
  'Ferreiro experiente', 'Alquimista excêntrico', 'Mercador de especiarias',
  'Guarda aposentado', 'Escriba da guilda', 'Estalajadeiro desconfiado',
  'Caçador de recompensas', 'Curandeiro errante', 'Bardo sem plateia',
  'Cartógrafo obsessivo', 'Contrabandista discreto', 'Sacerdote de templo antigo',
];

const TRACOS_NPC = [
  'tem uma cicatriz em meia-lua no queixo e evita contato visual',
  'fala sempre sussurrando como se as paredes tivessem ouvidos',
  'gira uma moeda de prata antiga entre os dedos enquanto pensa',
  'ri alto nos momentos mais inadequados da conversa',
  'carrega um corvo treinado que repete a última palavra das frases',
  'cheira fortemente a cravo, pólvora e pergaminho úmido',
  'usa óculos com uma lente rachada e anota tudo em um caderno gasto',
  'manca levemente da perna esquerda e apoia-se num cajado entalhado',
];

const SEGREDOS_NPC = [
  'está fugindo de uma dívida impagável com a guilda dos ladrões local.',
  'guarda no porão um mapa incompleto para uma cripta esquecida.',
  'testemunhou um nobre local negociando com cultistas há três noites.',
  'é na verdade um agente infiltrado observando os movimentos do grupo.',
  'vendeu por acidente um artefato amaldiçoado e precisa recuperá-lo.',
  'sabe a senha secreta para entrar nos túneis sob a fortaleza.',
  'possui uma carta selada destinada a alguém que desapareceu na floresta.',
  'protege um parente que despertou poderes mágicos instáveis.',
];

export interface ResultadoGerador {
  titulo: string;
  categoria: 'npc' | 'local' | 'missao';
  texto: string;
}

export function gerarNpcAleatorio(): ResultadoGerador {
  const nome = `${pick(NOMES_FANTASIA)} ${pick(SOBRENOMES)}`;
  const raca = pick(RACAS_NPC);
  const ocupacao = pick(OCUPACOES);
  const traco = pick(TRACOS_NPC);
  const segredo = pick(SEGREDOS_NPC);
  return {
    titulo: `${nome} (${raca})`,
    categoria: 'npc',
    texto: `Papel: ${ocupacao}.\nTraço marcante: ${traco}.\nSegredo / Gancho: ${segredo}`,
  };
}

const TAVERNA_INICIO = [
  'O Javali', 'A Lanterna', 'O Grifo', 'A Adaga', 'O Caldeirão',
  'A Coroa', 'O Corvo', 'O Barril', 'A Estrela', 'O Escudo',
];
const TAVERNA_FIM = [
  'Cansado', 'de Bronze', 'Enferrujado', 'da Lua Cheia', 'Dourado',
  'do Sul', 'Partida', 'Sombrio', 'da Neblina', 'Cantante',
];
const ATMOSFERAS = [
  'Lareira crepitando, cheiro de ensopado apimentado e músicos afinando alaúdes no canto.',
  'Ambiente abafado, mesas marcadas por facas e clientes conversando em voz baixa.',
  'Salão amplo com troféus de caça nas paredes e risadas ruidosas de mercenários.',
  'Pequena e aconchegante, iluminada por velas azuis e frequentada por estudiosos locais.',
];
const ESPECIALIDADES = [
  'Hidromel temperado com mel de urze (4 PP)',
  'Ensopado de javali com pão de centeio quente (5 PP)',
  'Cerveja escura anã servida em canecas de ferro (3 PP)',
  'Vinho élfico seco de safra rara (1 PO)',
];
const RUMORES = [
  'Dizem que os sinos da torre abandonada tocaram sozinhos à meia-noite.',
  'Uma caravana de minério sumiu na estrada norte sem deixar rastros de luta.',
  'O prefeito oferece 150 PO por qualquer prova sobre o sumiço do arquivista.',
  'Pescadores juram ter visto luzes esverdeadas sob o lago congelado.',
];

export function gerarTavernaAleatoria(): ResultadoGerador {
  const nome = `${pick(TAVERNA_INICIO)} ${pick(TAVERNA_FIM)}`;
  const dono = `${pick(NOMES_FANTASIA)} ${pick(SOBRENOMES)} (${pick(RACAS_NPC)})`;
  return {
    titulo: `Taverna: ${nome}`,
    categoria: 'local',
    texto: `Taverneiro: ${dono}.\nAtmosfera: ${pick(ATMOSFERAS)}\nEspecialidade: ${pick(ESPECIALIDADES)}.\nRumor no balcão: ${pick(RUMORES)}`,
  };
}

const GANCHOS = [
  {
    titulo: 'Caravana Emboscada na Estrada',
    texto: 'Uma carroça tombada bloqueia a trilha ainda fumegando. Um sobrevivente ferido entrega um baú trancado e pede que não o abram antes de chegar à cidade.',
  },
  {
    titulo: 'O Leilão do Relógio Parado',
    texto: 'Um colecionador convida os heróis para proteger um leilão noturno onde um artefato desconhecido começa a pulsar sempre que alguém mente na sala.',
  },
  {
    titulo: 'Sinais na Mina Fechada',
    texto: 'Mineradores recusam-se a voltar ao túnel 4 após encontrarem uma porta de pedra coberta de runas intactas e pegadas de botas de ferro no pó.',
  },
  {
    titulo: 'A Mensagem no Corvo Ferido',
    texto: 'Um corvo mensageiro cai aos pés do grupo com um cilindro lacrado em cera vermelha: o pedido de socorro é datado de dez anos atrás.',
  },
  {
    titulo: 'Névoa que Devolve Ecos',
    texto: 'Durante o acampamento, uma neblina densa cerca o grupo e começa a reproduzir vozes de conhecidos chamando por ajuda a poucos metros das árvores.',
  },
];

export function gerarGanchoAleatorio(): ResultadoGerador {
  const g = pick(GANCHOS);
  return { titulo: g.titulo, categoria: 'missao', texto: g.texto };
}

// ---------- Divisor de Tesouro e Conversor de Moedas ----------

const VALOR_EM_PC: Record<MoedaKey, number> = {
  pc: 1,
  pp: 10,
  pe: 50,
  po: 100,
  pl: 1000,
};

export function dividirTesouro(po: number, pp: number, pc: number, numJogadores: number) {
  const n = Math.max(1, Math.floor(numJogadores || 1));
  const totalPc =
    Math.max(0, Math.floor(po || 0)) * 100 +
    Math.max(0, Math.floor(pp || 0)) * 10 +
    Math.max(0, Math.floor(pc || 0));
  const porJogadorPc = Math.floor(totalPc / n);
  const restoPc = totalPc % n;

  const poCada = Math.floor(porJogadorPc / 100);
  const ppCada = Math.floor((porJogadorPc % 100) / 10);
  const pcCada = porJogadorPc % 10;

  return { poCada, ppCada, pcCada, restoPc, totalPc };
}

/**
 * Desconta um valor em qualquer moeda da carteira com conversao automatica de troco.
 * Retorna null se nao houver saldo total suficiente.
 */
export function gastarMoedas(
  carteira: Moedas,
  valor: number,
  moeda: MoedaKey,
): Moedas | null {
  const qtd = Math.max(0, Math.floor(valor));
  if (qtd <= 0) return carteira;

  // Se ja tem saldo suficiente na moeda exata, subtrai direto sem mexer nas outras
  if ((carteira[moeda] ?? 0) >= qtd) {
    return { ...carteira, [moeda]: (carteira[moeda] ?? 0) - qtd };
  }

  const custoPc = qtd * VALOR_EM_PC[moeda];
  const totalPc =
    (carteira.pl ?? 0) * 1000 +
    (carteira.po ?? 0) * 100 +
    (carteira.pe ?? 0) * 50 +
    (carteira.pp ?? 0) * 10 +
    (carteira.pc ?? 0);

  if (totalPc < custoPc) return null;

  let restante = totalPc - custoPc;
  const pl = Math.floor(restante / 1000);
  restante %= 1000;
  const po = Math.floor(restante / 100);
  restante %= 100;
  const pp = Math.floor(restante / 10);
  const pc = restante % 10;

  return { pl, po, pe: 0, pp, pc };
}

/** Consolida moedas menores (PC, PP, PE) em PO para manter a carteira organizada. */
export function consolidarMoedas(carteira: Moedas): Moedas {
  let totalPc =
    (carteira.po ?? 0) * 100 +
    (carteira.pe ?? 0) * 50 +
    (carteira.pp ?? 0) * 10 +
    (carteira.pc ?? 0);

  const po = Math.floor(totalPc / 100);
  totalPc %= 100;
  const pp = Math.floor(totalPc / 10);
  const pc = totalPc % 10;

  return { pl: carteira.pl ?? 0, po, pe: 0, pp, pc };
}
