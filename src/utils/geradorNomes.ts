export type EstiloNome =
  | 'aleatorio'
  | 'humano'
  | 'elfo'
  | 'anao'
  | 'tiefling'
  | 'draconato'
  | 'pequeno'
  | 'orc';

export const ESTILOS_NOME: { id: EstiloNome; label: string }[] = [
  { id: 'aleatorio', label: 'Aleatório' },
  { id: 'humano', label: 'Humano' },
  { id: 'elfo', label: 'Elfo' },
  { id: 'anao', label: 'Anão' },
  { id: 'tiefling', label: 'Tiefling' },
  { id: 'draconato', label: 'Draconato' },
  { id: 'pequeno', label: 'Halfling/Gnomo' },
  { id: 'orc', label: 'Meio-Orc' },
];

interface PoolNomes {
  nomes: string[];
  sobrenomes: string[];
}

const POOLS: Record<Exclude<EstiloNome, 'aleatorio'>, PoolNomes> = {
  humano: {
    nomes: [
      'Alden', 'Rowan', 'Elena', 'Garrick', 'Lyra', 'Marcus', 'Clara', 'Cedric',
      'Freya', 'Dorian', 'Mira', 'Lucian', 'Talia', 'Bram', 'Isolde', 'Vance',
      'Sera', 'Henrik', 'Nadia', 'Corvus',
    ],
    sobrenomes: [
      'Corvinal', 'Valemonte', 'Solaris', 'Pedraforte', 'Vento-Frio', 'Lâmina-Alta',
      'Monteverde', 'Alvorada', 'Ferro-Branco', 'da Torre', 'Lobo-Cinza', 'Ribeiro',
      'Fogo-Vivo', 'Castelo-Negro', 'Bravura', 'Sombra-Norte',
    ],
  },
  elfo: {
    nomes: [
      'Aelar', 'Sylvaris', 'Theren', 'Caelynn', 'Lia', 'Faelar', 'Aramil', 'Keyleth',
      'Galinndan', 'Sariel', 'Varis', 'Naivara', 'Quarion', 'Althaea', 'Erevan', 'Mialee',
    ],
    sobrenomes: [
      'Brisa-Prata', 'Folhaluna', 'Estrelalvo', 'Orvalho', 'Amastacia', 'Galanodel',
      'Siannodel', 'Ilphelkiir', 'Vento-Claro', 'Raio-de-Sol', 'Bosque-Eterno', 'Flor-da-Noite',
    ],
  },
  anao: {
    nomes: [
      'Thorin', 'Dain', 'Brynja', 'Orsik', 'Kathra', 'Baern', 'Darrak', 'Amber',
      'Flint', 'Helja', 'Rurik', 'Vistra', 'Ulfgar', 'Diesa', 'Tordek', 'Falkrunn',
    ],
    sobrenomes: [
      'Barbaferro', 'Martelo-Frio', 'Forjaforte', 'Pedra-Negra', 'Machado-Vivo', 'Escudo-de-Ouro',
      'Bigorna', 'Pico-Alto', 'Fogo-da-Mina', 'Punho-de-Aço', 'Rocha-Firme', 'Cerveja-Brava',
    ],
  },
  tiefling: {
    nomes: [
      'Kaelen', 'Morthos', 'Kallista', 'Akmenos', 'Orianna', 'Damakos', 'Bryseis', 'Ekemon',
      'Nemeia', 'Therai', 'Rieta', 'Skamos', 'Damaia', 'Leucis', 'Makaria', 'Pelaios',
    ],
    sobrenomes: [
      'Cinza-Rubro', 'Sombra-Viva', 'Chama-Fria', '(Esperança)', '(Vingança)', '(Destino)',
      '(Audácia)', '(Silêncio)', 'Braseiro', 'Noite-Eterna', 'Chifre-Prata', 'Crepúsculo',
    ],
  },
  draconato: {
    nomes: [
      'Rhogar', 'Bharash', 'Akra', 'Torinn', 'Sora', 'Arjhan', 'Balasar', 'Biri',
      'Donaar', 'Farideh', 'Ghesh', 'Kava', 'Kriv', 'Mishann', 'Nadarr', 'Thava',
    ],
    sobrenomes: [
      'Escama-Brava', 'Trovão-Dourado', 'Chamasol', 'Garra-Férrea', 'Vento-Fogo', 'Asa-Rubra',
      'Sopro-Gélido', 'Coração-de-Brasa', 'Presa-Real', 'Tempestade', 'Céu-Ardente', 'Drakkon',
    ],
  },
  pequeno: {
    nomes: [
      'Milo', 'Rosie', 'Alston', 'Breena', 'Pippin', 'Cade', 'Lidda', 'Fonkin',
      'Nissa', 'Merric', 'Verna', 'Zook', 'Bimpnottin', 'Corrin', 'Jillian', 'Wrenn',
    ],
    sobrenomes: [
      'Pé-Leve', 'Folha-Doce', 'Engrenagem', 'Colina-Verde', 'Faísca', 'Bom-Barril',
      'Chá-Quente', 'Cabelo-de-Cobre', 'Passo-Rápido', 'Pote-de-Ouro', 'Lente-Fina', 'Ramo-Alto',
    ],
  },
  orc: {
    nomes: [
      'Grom', 'Shautha', 'Dench', 'Baggi', 'Krusk', 'Feng', 'Emen', 'Henk',
      'Mhurren', 'Neega', 'Ront', 'Sutha', 'Thokk', 'Vola', 'Holg', 'Yevelda',
    ],
    sobrenomes: [
      'Quebra-Osso', 'Presa-Forte', 'Punho-Rude', 'Pele-Cinza', 'Cicatriz', 'Machado-Sangrento',
      'Trovejante', 'Lança-Quebrada', 'Olho-de-Fogo', 'Grito-de-Guerra', 'Fúria-da-Pedra', 'Dente-Largo',
    ],
  },
};

const CHAVES_ESTILO = Object.keys(POOLS) as Exclude<EstiloNome, 'aleatorio'>[];

const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

export function gerarNomePersonagem(estilo: EstiloNome = 'aleatorio', atual?: string): string {
  const chave = estilo === 'aleatorio' ? pick(CHAVES_ESTILO) : estilo;
  const pool = POOLS[chave];

  for (let i = 0; i < 6; i++) {
    const candidato = `${pick(pool.nomes)} ${pick(pool.sobrenomes)}`;
    if (candidato !== atual) return candidato;
  }
  return `${pick(pool.nomes)} ${pick(pool.sobrenomes)}`;
}
