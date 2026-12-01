import { Ficha } from '@/types/ficha';
import { bonusProficiencia, calcularSlotsPorClasseNivel, clamp, fmt, modificador } from '@/utils/calc';

export interface TemplateOneShot {
  id: string;
  papel: string;
  resumo: string;
  ficha: Partial<Ficha>;
}

/**
 * 6 personagens prontos de Nivel 1 (Standard Array equilibrado, ataques, equipamentos e magias configurados)
 * prontos para clonar em 1 clique para sessoes One-Shot ou iniciantes.
 */
export const TEMPLATES_ONESHOT: TemplateOneShot[] = [
  {
    id: 'oneshot-guerreiro',
    papel: 'Linha de Frente e Defesa',
    resumo: 'Anão das Colinas com espada longa, escudo pesado e Retomar o Fôlego configurado.',
    ficha: {
      titulo: 'Thorek Escudo-de-Ferro',
      raca: 'Dwarf (Hill)',
      classe: 'Fighter',
      subclasse: 'Champion',
      antecedente: 'Soldier',
      nivel: 1,
      atributos: { for: 16, des: 12, con: 16, int: 8, sab: 13, car: 10 },
      ca: 18,
      iniciativaExtra: 0,
      deslocamento: 7.5,
      pv: { atual: 14, total: 14, temp: 0 },
      dadosVida: { faces: 10, total: 1, usados: 0 },
      salvaguardas: { for: true, des: false, con: true, int: false, sab: false, car: false },
      pericias: { atletismo: 1, intimidacao: 1, percepcao: 1, sobrevivencia: 1 },
      recursos: [
        { id: 'rec-folego', nome: 'Retomar o Fôlego (1d10+1)', total: 1, usados: 0, descanso: 'curto' },
      ],
      ataques: [
        { id: 'atk-espada', nome: 'Espada Longa', bonus: '+5', dano: '1d8+3', alcance: '1,5m', tipoDano: 'Cortante' },
        { id: 'atk-machadinha', nome: 'Machadinha (Arremesso)', bonus: '+5', dano: '1d6+3', alcance: '6/18m', tipoDano: 'Cortante' },
      ],
      moedas: { pc: 0, pp: 0, pe: 0, po: 15, pl: 0 },
      itensEquipamento: [
        { id: 'it-cota', nome: 'Cota de Malha (CA 16)', qtd: '1', equipado: true, peso: 27.5 },
        { id: 'it-escudo', nome: 'Escudo de Aço (+2 CA)', qtd: '1', equipado: true, peso: 3 },
        { id: 'it-espada', nome: 'Espada Longa', qtd: '1', equipado: true, peso: 1.5 },
        { id: 'it-kit', nome: 'Pacote de Aventureiro', qtd: '1', equipado: false, peso: 10 },
      ],
      caracteristicas: [
        {
          id: 'car-defesa',
          nome: 'Estilo de Luta: Defesa',
          origem: 'Classe',
          descricao: 'Enquanto estiver usando armadura, você recebe +1 de bônus na CA (já somado).',
        },
        {
          id: 'car-anao',
          nome: 'Tenacidade Anã e Resiliência',
          origem: 'Raça',
          descricao: 'Vantagem contra veneno, resistência a dano de veneno e +1 PV máximo por nível.',
        },
      ],
      idiomasProf: 'Comum, Anão. Todas as armaduras, escudos, armas simples e marciais.',
      personalidade: {
        tracos: 'Sempre confiro as dobradiças e saídas de qualquer taverna antes de sentar.',
        ideais: 'Dever. Ninguém da minha companhia fica para trás no campo de batalha.',
        ligacoes: 'Carrego o brasão partido do meu antigo pelotão nas montanhas.',
        defeitos: 'Recuso recuar mesmo quando as chances estão claramente contra nós.',
      },
      lore: {
        nome: 'Thorek Escudo-de-Ferro',
        idade: '84 anos',
        altura: '1,38 m',
        peso: '78 kg',
        olhos: 'Castanhos escuros',
        pele: 'Bronzeada',
        cabelos: 'Barba negra trançada',
        aparencia: 'Veterano robusto com cicatrizes de guerra e armadura impecavelmente polida.',
        avatar: '',
        historia: 'Ex-sargento das patrulhas subterrâneas, Thorek viaja oferecendo sua lâmina para proteger caravanas e explorar ruínas antigas.',
        aliados: 'Guilda dos Ferreiros do Norte',
        outras: '',
        tesouro: 'Insígnia de ferro da 3a Companhia',
      },
    },
  },
  {
    id: 'oneshot-mago',
    papel: 'Controle Arcano e Dano em Área',
    resumo: 'Alto Elfo estudioso com Mísseis Mágicos, Armadura Arcana, Escudo Arcano e Raio de Fogo.',
    ficha: {
      titulo: 'Aelindor Véu-Estelar',
      raca: 'Elf (High)',
      classe: 'Wizard',
      subclasse: 'School of Evocation',
      antecedente: 'Sage',
      nivel: 1,
      atributos: { for: 8, des: 14, con: 14, int: 16, sab: 12, car: 10 },
      ca: 12,
      iniciativaExtra: 0,
      deslocamento: 9,
      pv: { atual: 8, total: 8, temp: 0 },
      dadosVida: { faces: 6, total: 1, usados: 0 },
      salvaguardas: { for: false, des: false, con: false, int: true, sab: true, car: false },
      pericias: { arcanismo: 1, historia: 1, investigacao: 1, percepcao: 1 },
      recursos: [
        { id: 'rec-recup', nome: 'Recuperação Arcana', total: 1, usados: 0, descanso: 'longo' },
      ],
      ataques: [
        { id: 'atk-raio', nome: 'Raio de Fogo (Fire Bolt)', bonus: '+5', dano: '1d10', alcance: '36m', tipoDano: 'Ígneo' },
        { id: 'atk-adaga', nome: 'Adaga', bonus: '+4', dano: '1d4+2', alcance: '1,5m / 6m', tipoDano: 'Perfurante' },
      ],
      moedas: { pc: 0, pp: 0, pe: 0, po: 12, pl: 0 },
      itensEquipamento: [
        { id: 'it-grimorio', nome: 'Grimório Encadernado em Couro Azul', qtd: '1', equipado: true, peso: 1.5 },
        { id: 'it-foco', nome: 'Orbe de Cristal Arcano', qtd: '1', equipado: true, peso: 1 },
        { id: 'it-estudioso', nome: 'Pacote de Estudioso', qtd: '1', equipado: false, peso: 5 },
      ],
      caracteristicas: [
        {
          id: 'car-recup-arcana',
          nome: 'Recuperação Arcana',
          origem: 'Classe',
          descricao: '1x por dia após um descanso curto, recupere um espaço de magia de 1o círculo.',
        },
        {
          id: 'car-ancestral',
          nome: 'Ancestral Feérico e Transe',
          origem: 'Raça',
          descricao: 'Vantagem contra ser enfeitiçado, imune a sono mágico e descanso longo em 4h de meditação.',
        },
      ],
      conjurador: {
        classe: 'Wizard',
        habilidade: 'int',
        truques: [
          { nome: 'Fire Bolt', fonte: 'PHB', nivel: 0, escola: 'Evocação' },
          { nome: 'Mage Hand', fonte: 'PHB', nivel: 0, escola: 'Conjuração' },
          { nome: 'Prestidigitation', fonte: 'PHB', nivel: 0, escola: 'Transmutação' },
        ],
        slots: {
          '1': { total: 2, usados: 0 },
          '2': { total: 0, usados: 0 },
          '3': { total: 0, usados: 0 },
          '4': { total: 0, usados: 0 },
          '5': { total: 0, usados: 0 },
          '6': { total: 0, usados: 0 },
          '7': { total: 0, usados: 0 },
          '8': { total: 0, usados: 0 },
          '9': { total: 0, usados: 0 },
        },
        magias: {
          '1': [
            { nome: 'Magic Missile', fonte: 'PHB', nivel: 1, escola: 'Evocação', preparada: true },
            { nome: 'Mage Armor', fonte: 'PHB', nivel: 1, escola: 'Abjuração', preparada: true },
            { nome: 'Shield', fonte: 'PHB', nivel: 1, escola: 'Abjuração', preparada: true },
            { nome: 'Sleep', fonte: 'PHB', nivel: 1, escola: 'Encantamento', preparada: true },
            { nome: 'Detect Magic', fonte: 'PHB', nivel: 1, escola: 'Adivinhação', preparada: false },
          ],
          '2': [],
          '3': [],
          '4': [],
          '5': [],
          '6': [],
          '7': [],
          '8': [],
          '9': [],
        },
      },
      idiomasProf: 'Comum, Élfico, Dracônico, Silvestre.',
      personalidade: {
        tracos: 'Anoto observações sobre cada criatura ou runa incomum que encontramos.',
        ideais: 'Conhecimento. Compreender os mistérios do mundo é o maior poder que existe.',
        ligacoes: 'Procuro páginas perdidas de um tratado élfico sobre portais planares.',
        defeitos: 'Fico distraído facilmente diante de relíquias mágicas perigosas.',
      },
      lore: {
        nome: 'Aelindor Véu-Estelar',
        idade: '126 anos',
        altura: '1,80 m',
        peso: '66 kg',
        olhos: 'Prateados',
        pele: 'Pálida',
        cabelos: 'Brancos longos',
        aparencia: 'Manto azul-noite com símbolos astronômicos discretos nas mangas.',
        avatar: '',
        historia: 'Pesquisador de uma academia arcana costeira, Aelindor deixou as bibliotecas para testar suas fórmulas em masmorras reais.',
        aliados: 'Círculo Cartográfico Astral',
        outras: '',
        tesouro: 'Pena de corvo encantada que nunca seca',
      },
    },
  },
  {
    id: 'oneshot-ladino',
    papel: 'Furtividade, Perícias e Dano Preciso',
    resumo: 'Halfling Pés-Leves especialista em Furtividade e Ferramentas de Ladrão com Ataque Furtivo.',
    ficha: {
      titulo: 'Lira Passo-Sombrio',
      raca: 'Halfling (Lightfoot)',
      classe: 'Rogue',
      subclasse: 'Thief',
      antecedente: 'Criminal',
      nivel: 1,
      atributos: { for: 8, des: 16, con: 14, int: 12, sab: 13, car: 14 },
      ca: 14,
      iniciativaExtra: 0,
      deslocamento: 7.5,
      pv: { atual: 10, total: 10, temp: 0 },
      dadosVida: { faces: 8, total: 1, usados: 0 },
      salvaguardas: { for: false, des: true, con: false, int: true, sab: false, car: false },
      pericias: {
        acrobacia: 1,
        enganacao: 1,
        furtividade: 2,
        investigacao: 1,
        percepcao: 2,
        prestidigitacao: 1,
      },
      ataques: [
        { id: 'atk-rapiera', nome: 'Rapieira', bonus: '+5', dano: '1d8+3', alcance: '1,5m', tipoDano: 'Perfurante' },
        { id: 'atk-arco', nome: 'Arco Curto', bonus: '+5', dano: '1d6+3', alcance: '24/96m', tipoDano: 'Perfurante' },
        { id: 'atk-furtivo', nome: 'Ataque Furtivo (Extra 1/turno)', bonus: '+0', dano: '1d6', alcance: 'Especial', tipoDano: 'Arma' },
      ],
      moedas: { pc: 0, pp: 0, pe: 0, po: 18, pl: 0 },
      itensEquipamento: [
        { id: 'it-couro', nome: 'Armadura de Couro (CA 11+DES)', qtd: '1', equipado: true, peso: 5 },
        { id: 'it-rapiera', nome: 'Rapieira', qtd: '1', equipado: true, peso: 1 },
        { id: 'it-arco', nome: 'Arco Curto + 20 Flechas', qtd: '1', equipado: true, peso: 1.5 },
        { id: 'it-gazuas', nome: 'Ferramentas de Ladrão', qtd: '1', equipado: true, peso: 0.5 },
      ],
      caracteristicas: [
        {
          id: 'car-furtivo',
          nome: 'Ataque Furtivo (1d6) e Especialização',
          origem: 'Classe',
          descricao: '+1d6 de dano com vantagem ou aliado a 1,5m do alvo. Bônus dobrado em Furtividade e Percepção.',
        },
        {
          id: 'car-sortudo',
          nome: 'Sortudo Halfling',
          origem: 'Raça',
          descricao: 'Quando rolar 1 natural no d20 em ataque, teste ou salvaguarda, você pode rolar o dado novamente.',
        },
      ],
      idiomasProf: 'Comum, Halfling, Gíria de Ladrão. Ferramentas de Ladrão.',
      personalidade: {
        tracos: 'Tenho sempre um plano de fuga e um sorriso inocente para os guardas.',
        ideais: 'Liberdade. Cadeados existem apenas para testar minha paciência.',
        ligacoes: 'Devo um grande favor ao mentor que me tirou das ruas do porto.',
        defeitos: 'Se algo brilha e está trancado a sete chaves, preciso descobrir o que é.',
      },
      lore: {
        nome: 'Lira Passo-Sombrio',
        idade: '29 anos',
        altura: '0,94 m',
        peso: '19 kg',
        olhos: 'Verdes vivos',
        pele: 'Clara sardenta',
        cabelos: 'Ruivos curtos',
        aparencia: 'Capa cinza-chumbo silenciosa e cinto repleto de pequenas bolsas e gazuas.',
        avatar: '',
        historia: 'Especialista em recuperar relíquias de cofres nobres sem deixar rastros, Lira agora usa seus talentos em expedições legítimas (quase sempre).',
        aliados: 'Contatos do Mercado Cinzento',
        outras: '',
        tesouro: 'Moeda antiga sem brasão que usa para truques de mãos',
      },
    },
  },
  {
    id: 'oneshot-clerigo',
    papel: 'Suporte, Cura e Tanque Sagrado',
    resumo: 'Humano Clérigo do Domínio da Vida com CA 18, Palavra Curativa, Bênção e Chama Sagrada.',
    ficha: {
      titulo: 'Irmão Cassian Solari',
      raca: 'Human',
      classe: 'Cleric',
      subclasse: 'Life Domain',
      antecedente: 'Acolyte',
      nivel: 1,
      atributos: { for: 15, des: 10, con: 14, int: 11, sab: 16, car: 13 },
      ca: 18,
      iniciativaExtra: 0,
      deslocamento: 9,
      pv: { atual: 10, total: 10, temp: 0 },
      dadosVida: { faces: 8, total: 1, usados: 0 },
      salvaguardas: { for: false, des: false, con: false, int: false, sab: true, car: true },
      pericias: { intuicao: 1, medicina: 1, persuasao: 1, religiao: 1 },
      ataques: [
        { id: 'atk-maca', nome: 'Maça Pesada', bonus: '+4', dano: '1d6+2', alcance: '1,5m', tipoDano: 'Contundente' },
        { id: 'atk-chama', nome: 'Chama Sagrada (CD 13 DES)', bonus: '+0', dano: '1d8', alcance: '18m', tipoDano: 'Radiante' },
      ],
      moedas: { pc: 0, pp: 0, pe: 0, po: 15, pl: 0 },
      itensEquipamento: [
        { id: 'it-malha-clerigo', nome: 'Cota de Malha (CA 16)', qtd: '1', equipado: true, peso: 27.5 },
        { id: 'it-escudo-rel', nome: 'Escudo com Símbolo Sagrado (+2 CA)', qtd: '1', equipado: true, peso: 3 },
        { id: 'it-maca', nome: 'Maça', qtd: '1', equipado: true, peso: 2 },
        { id: 'it-sac', nome: 'Pacote de Sacerdote', qtd: '1', equipado: false, peso: 8 },
      ],
      caracteristicas: [
        {
          id: 'car-discipulo',
          nome: 'Discípulo da Vida',
          origem: 'Classe',
          descricao: 'Suas magias de cura de 1o círculo ou superior recuperam 2 + nível da magia PV adicionais.',
        },
      ],
      conjurador: {
        classe: 'Cleric',
        habilidade: 'sab',
        truques: [
          { nome: 'Sacred Flame', fonte: 'PHB', nivel: 0, escola: 'Evocação' },
          { nome: 'Guidance', fonte: 'PHB', nivel: 0, escola: 'Adivinhação' },
          { nome: 'Spare the Dying', fonte: 'PHB', nivel: 0, escola: 'Necromancia' },
        ],
        slots: {
          '1': { total: 2, usados: 0 },
          '2': { total: 0, usados: 0 },
          '3': { total: 0, usados: 0 },
          '4': { total: 0, usados: 0 },
          '5': { total: 0, usados: 0 },
          '6': { total: 0, usados: 0 },
          '7': { total: 0, usados: 0 },
          '8': { total: 0, usados: 0 },
          '9': { total: 0, usados: 0 },
        },
        magias: {
          '1': [
            { nome: 'Bless', fonte: 'PHB', nivel: 1, escola: 'Encantamento', preparada: true },
            { nome: 'Cure Wounds', fonte: 'PHB', nivel: 1, escola: 'Evocação', preparada: true },
            { nome: 'Healing Word', fonte: 'PHB', nivel: 1, escola: 'Evocação', preparada: true },
            { nome: 'Guiding Bolt', fonte: 'PHB', nivel: 1, escola: 'Evocação', preparada: true },
            { nome: 'Shield of Faith', fonte: 'PHB', nivel: 1, escola: 'Abjuração', preparada: true },
          ],
          '2': [],
          '3': [],
          '4': [],
          '5': [],
          '6': [],
          '7': [],
          '8': [],
          '9': [],
        },
      },
      idiomasProf: 'Comum, Celestial, Élfico. Todas as armaduras e escudos.',
      personalidade: {
        tracos: 'Mantenho a voz calma mesmo no meio da tempestade mais violenta.',
        ideais: 'Compaixão. A luz só tem valor quando compartilhada com quem sofre.',
        ligacoes: 'Jurei restaurar o santuário de fronteira onde fui acolhido na infância.',
        defeitos: 'Confio demais na promessa de redenção de inimigos derrotados.',
      },
      lore: {
        nome: 'Irmão Cassian Solari',
        idade: '33 anos',
        altura: '1,79 m',
        peso: '82 kg',
        olhos: 'Cinzentos',
        pele: 'Morena clara',
        cabelos: 'Castanhos curtos',
        aparencia: 'Tabardo prateado sobre cota de malha reluzente e relicário pendurado no pescoço.',
        avatar: '',
        historia: 'Curandeiro peregrino enviado por sua ordem para amparar vilarejos distantes e combater maldições antigas.',
        aliados: 'Ordem da Alvorada Prateada',
        outras: '',
        tesouro: 'Relicário de prata gravado com preces antigas',
      },
    },
  },
  {
    id: 'oneshot-bruxo',
    papel: 'Dano Mágico Constante e Carisma Social',
    resumo: 'Tiefling Bruxo com Rajada Mística, Bruxaria (Hex), Repreensão Infernal e alta Persuasão.',
    ficha: {
      titulo: 'Malakor Voz-de-Cinza',
      raca: 'Tiefling',
      classe: 'Warlock',
      subclasse: 'The Fiend',
      antecedente: 'Charlatan',
      nivel: 1,
      atributos: { for: 8, des: 14, con: 14, int: 12, sab: 10, car: 16 },
      ca: 13,
      iniciativaExtra: 0,
      deslocamento: 9,
      pv: { atual: 10, total: 10, temp: 0 },
      dadosVida: { faces: 8, total: 1, usados: 0 },
      salvaguardas: { for: false, des: false, con: false, int: false, sab: true, car: true },
      pericias: { arcanismo: 1, enganacao: 1, intimidacao: 1, persuasao: 1 },
      ataques: [
        { id: 'atk-rajada', nome: 'Rajada Mística (Eldritch Blast)', bonus: '+5', dano: '1d10', alcance: '36m', tipoDano: 'Energia' },
        { id: 'atk-adaga-bruxo', nome: 'Adaga Ritual', bonus: '+4', dano: '1d4+2', alcance: '1,5m / 6m', tipoDano: 'Perfurante' },
      ],
      moedas: { pc: 0, pp: 0, pe: 0, po: 15, pl: 0 },
      itensEquipamento: [
        { id: 'it-couro-b', nome: 'Armadura de Couro (CA 11+DES)', qtd: '1', equipado: true, peso: 5 },
        { id: 'it-foco-b', nome: 'Amuleto de Obsidiana (Foco Arcano)', qtd: '1', equipado: true, peso: 0.5 },
        { id: 'it-adagas', nome: 'Adagas', qtd: '2', equipado: true, peso: 1 },
      ],
      caracteristicas: [
        {
          id: 'car-bencao-obscura',
          nome: 'Bênção do Obscuro',
          origem: 'Classe',
          descricao: 'Ao reduzir uma criatura hostil a 0 PV, você recebe 4 PV temporários (CAR + nível de bruxo).',
        },
        {
          id: 'car-res-infernal',
          nome: 'Resistência Infernal e Visão no Escuro',
          origem: 'Raça',
          descricao: 'Resistência a dano ígneo e visão no escuro de 18m.',
        },
      ],
      conjurador: {
        classe: 'Warlock',
        habilidade: 'car',
        truques: [
          { nome: 'Eldritch Blast', fonte: 'PHB', nivel: 0, escola: 'Evocação' },
          { nome: 'Minor Illusion', fonte: 'PHB', nivel: 0, escola: 'Ilusão' },
          { nome: 'Thaumaturgy', fonte: 'PHB', nivel: 0, escola: 'Transmutação' },
        ],
        slots: {
          '1': { total: 1, usados: 0 },
          '2': { total: 0, usados: 0 },
          '3': { total: 0, usados: 0 },
          '4': { total: 0, usados: 0 },
          '5': { total: 0, usados: 0 },
          '6': { total: 0, usados: 0 },
          '7': { total: 0, usados: 0 },
          '8': { total: 0, usados: 0 },
          '9': { total: 0, usados: 0 },
        },
        magias: {
          '1': [
            { nome: 'Hex', fonte: 'PHB', nivel: 1, escola: 'Encantamento', preparada: true },
            { nome: 'Armor of Agathys', fonte: 'PHB', nivel: 1, escola: 'Abjuração', preparada: true },
          ],
          '2': [],
          '3': [],
          '4': [],
          '5': [],
          '6': [],
          '7': [],
          '8': [],
          '9': [],
        },
      },
      idiomasProf: 'Comum, Infernal. Kit de Disfarce e Kit de Falsificação.',
      personalidade: {
        tracos: 'Falo com elegância diplomática e trato contratos como obras de arte.',
        ideais: 'Ambição. O destino pertence a quem sabe negociar os próprios termos.',
        ligacoes: 'Busco uma cláusula esquecida para reescrever meu pacto ancestral.',
        defeitos: 'Nunca resisto a uma aposta ou barganha arriscada.',
      },
      lore: {
        nome: 'Malakor Voz-de-Cinza',
        idade: '27 anos',
        altura: '1,82 m',
        peso: '74 kg',
        olhos: 'Âmbar sólido',
        pele: 'Cinza-azulada',
        cabelos: 'Negros penteados para trás',
        aparencia: 'Chifres curvados discretos, sobretudo escuro de corte nobre e anel de obsidiana.',
        avatar: '',
        historia: 'Negociador astuto das cortes mercantis, Malakor selou um pacto em uma noite de desespero e hoje usa esse poder para desvendar segredos ocultos.',
        aliados: ' Sociedade do Sinete Quebrado',
        outras: '',
        tesouro: 'Contrato em pergaminho negro que não queima no fogo',
      },
    },
  },
  {
    id: 'oneshot-barbaro',
    papel: 'Dano Corpo a Corpo Brutal e Alta Vida',
    resumo: 'Meio-Orc Bárbaro com Machado Grande (1d12+3), Defesa sem Armadura e 2 usos de Fúria.',
    ficha: {
      titulo: 'Kaelen Quebra-Crânios',
      raca: 'Half-Orc',
      classe: 'Barbarian',
      subclasse: 'Path of the Berserker',
      antecedente: 'Outlander',
      nivel: 1,
      atributos: { for: 16, des: 14, con: 16, int: 8, sab: 12, car: 10 },
      ca: 15,
      iniciativaExtra: 0,
      deslocamento: 9,
      pv: { atual: 15, total: 15, temp: 0 },
      dadosVida: { faces: 12, total: 1, usados: 0 },
      salvaguardas: { for: true, des: false, con: true, int: false, sab: false, car: false },
      pericias: { atletismo: 1, intimidacao: 1, natureza: 1, sobrevivencia: 1 },
      recursos: [
        { id: 'rec-furia', nome: 'Fúria (+2 dano, resist. física)', total: 2, usados: 0, descanso: 'longo' },
        { id: 'rec-tenacidade', nome: 'Tenacidade Implacável (1 PV)', total: 1, usados: 0, descanso: 'longo' },
      ],
      ataques: [
        { id: 'atk-machadao', nome: 'Machado Grande', bonus: '+5', dano: '1d12+3', alcance: '1,5m', tipoDano: 'Cortante' },
        { id: 'atk-azagaia', nome: 'Azagaia (Arremesso)', bonus: '+5', dano: '1d6+3', alcance: '9/36m', tipoDano: 'Perfurante' },
      ],
      moedas: { pc: 0, pp: 0, pe: 0, po: 10, pl: 0 },
      itensEquipamento: [
        { id: 'it-machado-g', nome: 'Machado Grande', qtd: '1', equipado: true, peso: 3.5 },
        { id: 'it-azagaias', nome: 'Azagaias', qtd: '4', equipado: true, peso: 4 },
        { id: 'it-exp', nome: 'Pacote de Explorador', qtd: '1', equipado: false, peso: 10 },
      ],
      caracteristicas: [
        {
          id: 'car-furia',
          nome: 'Fúria e Defesa sem Armadura',
          origem: 'Classe',
          descricao: 'CA = 10 + DES + CON (15). Em Fúria: vantagem em FOR, +2 dano corpo a corpo e resistência a dano físico.',
        },
        {
          id: 'car-implacavel',
          nome: 'Tenacidade Implacável e Ataques Selvagens',
          origem: 'Raça',
          descricao: '1x por descanso longo, ao cair a 0 PV sem morrer na hora, volte com 1 PV. Críticos somam +1 dado de arma.',
        },
      ],
      idiomasProf: 'Comum, Orc, Gigante.',
      personalidade: {
        tracos: 'Julgo as pessoas pelas ações na estrada, nunca pelos títulos da corte.',
        ideais: 'Honra. Um guerreiro verdadeiro protege os mais fracos da tribo.',
        ligacoes: 'Viajo para provar meu valor e reconquistar o totem perdido do meu clã.',
        defeitos: 'Resolver discussões no grito ou no machado costuma ser minha primeira ideia.',
      },
      lore: {
        nome: 'Kaelen Quebra-Crânios',
        idade: '25 anos',
        altura: '1,96 m',
        peso: '108 kg',
        olhos: 'Dourados ferozes',
        pele: 'Verde-acinzentada',
        cabelos: 'Negros presos no topo',
        aparencia: 'Peles de lobo invernal nos ombros, pinturas tribais discretas e um machado imenso às costas.',
        avatar: '',
        historia: 'Batedor das tundras geladas, Kaelen desceu para as terras do sul seguindo pistas de saqueadores que roubaram relíquias do seu povo.',
        aliados: 'Clã Vento-Norte',
        outras: '',
        tesouro: 'Presa de urso-coruja entalhada',
      },
    },
  },
];

/** Escalona qualquer template One-Shot para um nivel alvo (1 a 20), ajustando PV, Dados de Vida, Ataques e Slots. */
export function escalonarTemplateOneShot(base: Partial<Ficha>, nivelAlvo: number): Partial<Ficha> {
  const nv = clamp(nivelAlvo, 1, 20);
  if (nv === 1) return base;
  const faces = base.dadosVida?.faces ?? 8;
  const attrs = base.atributos ?? { for: 10, des: 10, con: 10, int: 10, sab: 10, car: 10 };
  const modCon = modificador(attrs.con);
  const pvBase = base.pv?.total ?? Math.max(1, faces + modCon);
  const ganhoPorNivel = Math.max(1, Math.floor(faces / 2) + 1 + modCon);
  const novoPv = pvBase + (nv - 1) * ganhoPorNivel;

  const deltaProf = bonusProficiencia(nv) - bonusProficiencia(1);
  const ataques = (base.ataques ?? []).map((a) => {
    const bAtual = parseInt(a.bonus, 10);
    if (Number.isNaN(bAtual) || bAtual === 0) return a;
    return { ...a, bonus: fmt(bAtual + deltaProf) };
  });

  const novosSlots = base.conjurador?.habilidade
    ? calcularSlotsPorClasseNivel(base.conjurador.classe || base.classe || '', nv, base.conjurador.slots)
    : null;

  return {
    ...base,
    nivel: nv,
    pv: { atual: novoPv, total: novoPv, temp: 0 },
    dadosVida: { faces, total: nv, usados: 0 },
    ataques,
    conjurador: base.conjurador
      ? {
          ...base.conjurador,
          slots: novosSlots ?? base.conjurador.slots,
        }
      : undefined,
  };
}
