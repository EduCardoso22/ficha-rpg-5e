import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Label, Txt } from '@/components/ficha-ui';
import { DesktopBreakpoint, Fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuthStore } from '@/store/useAuthStore';
import { TutorialRect, useTutorialStore } from '@/store/useTutorialStore';

interface PassoTutorial {
  titulo: string;
  subtitulo: string;
  icone: keyof typeof Ionicons.glyphMap;
  rota?: '/(tabs)' | '/(tabs)/mesa' | '/(tabs)/compendio' | '/(tabs)/perfil';
  targetId?: string;
  dicas: string[];
}

const PASSOS: PassoTutorial[] = [
  {
    titulo: 'Passo a passo: Criando uma Ficha',
    subtitulo: 'Comece seu personagem oficial, pronto ou do Acervo em segundos',
    icone: 'document-text-outline',
    rota: '/(tabs)',
    targetId: 'fichas-nova',
    dicas: [
      '1. Toque em "Novo Herói" para criar do zero ou em "Acervo" para clonar fichas prontas de One-Shot e da comunidade.',
      '2. Escolha Raça, Classe, Subclasse e Antecedente do 5etools ou ative o modo Homebrew.',
      '3. Defina os 6 atributos e salve para abrir sua ficha pronta com rolagens automáticas.',
    ],
  },
  {
    titulo: 'Como usar a Sala de Mesa ao Vivo',
    subtitulo: 'Conecte o Mestre e os jogadores em tempo real na aba Mesa',
    icone: 'dice-outline',
    rota: '/(tabs)/mesa',
    targetId: 'mesa-conexao',
    dicas: [
      '1. Na aba "Mesa", digite um código (ex.: MESA-D20) e toque em "Entrar" ou use "Criar Sala".',
      '2. Alterne entre "Visão de Jogador" e "Visão do Mestre" (com Rolagem Oculta, Bestiário e Escudo).',
      '3. Use o Baú de Loot para o Mestre enviar moedas e itens direto para as fichas do grupo.',
    ],
  },
  {
    titulo: 'Como pesquisar no Compêndio',
    subtitulo: 'Consulte conteúdos bilíngues do 5etools e guias externos',
    icone: 'book-outline',
    rota: '/(tabs)/compendio',
    targetId: 'compendio-busca',
    dicas: [
      '1. Escolha a categoria no topo (Magias, Bestiário, Itens, Talentos, Classes ou Guias e Links).',
      '2. Digite na busca em português ou inglês e use "Filtros" para refinar por livro, raridade ou ND.',
      '3. Com uma ficha aberta, adicione itens, talentos ou monstros direto nela com 1 toque.',
    ],
  },
  {
    titulo: 'Como personalizar seu Perfil e o App',
    subtitulo: 'Deixe o visual e sua identidade na mesa do seu jeito',
    icone: 'color-palette-outline',
    rota: '/(tabs)/perfil',
    targetId: 'perfil-aparencia',
    dicas: [
      '1. No topo do Perfil, toque no lápis para editar seu apelido, papel na mesa, foto ou avatar.',
      '2. Em "Aparência e Paleta de Cores", alterne entre Claro, Escuro ou Sistema.',
      '3. Escolha a cor principal do app e do site entre as 5 paletas disponíveis.',
    ],
  },
  {
    titulo: 'Como adicionar Amigos',
    subtitulo: 'Conecte-se com os jogadores e Mestres da campanha',
    icone: 'person-add-outline',
    rota: '/(tabs)/perfil',
    targetId: 'perfil-amigos',
    dicas: [
      '1. Copie seu Código de Amigo destacado (ex.: D20-...) e envie para seus colegas.',
      '2. Na seção de Amigos logo abaixo, cole o código ou e-mail de alguém para enviar convite.',
      '3. Assim que a pessoa aceitar, vocês ficam conectados mutuamente na agenda.',
    ],
  },
  {
    titulo: 'Como compartilhar Fichas',
    subtitulo: 'Deixe o Mestre acompanhar sua ficha em tempo real',
    icone: 'share-social-outline',
    rota: '/(tabs)/perfil',
    targetId: 'perfil-amigos',
    dicas: [
      '1. Dentro da ficha aberta, toque no ícone de compartilhar no topo para liberar leitura por e-mail.',
      '2. Ou, na sua lista de Amigos aqui no Perfil, compartilhe a ficha aberta com 1 toque.',
    ],
  },
  {
    titulo: 'Contato e Sugestões de Edições',
    subtitulo: 'Ajude a evoluir o Fichas D&D com ideias e feedback',
    icone: 'logo-github',
    rota: '/(tabs)/perfil',
    targetId: 'perfil-ajuda',
    dicas: [
      '1. Toque em "GitHub (Sugerir ideias e edições)" para enviar sugestões pela aba Issues.',
      '2. Para contato direto, use o link do Instagram @Edu0_22_ logo abaixo.',
      '3. Sempre que quiser rever este guia, toque em "Refazer Tutorial do App". Bom jogo!',
    ],
  },
];

export function TutorialModal() {
  const t = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width: winW, height: winH } = useWindowDimensions();
  const isDesktop = winW >= DesktopBreakpoint;
  const user = useAuthStore((s) => s.user);
  const {
    aberto,
    passo,
    verificarTutorial,
    fecharTutorial,
    setPasso,
    resetarSessao,
    measureTarget,
  } = useTutorialStore();

  const [medida, setMedida] = useState<{ passo: number; rect: TutorialRect | null }>({
    passo: -1,
    rect: null,
  });

  useEffect(() => {
    if (user?.uid) {
      void verificarTutorial(user.uid);
    } else {
      resetarSessao();
    }
  }, [user?.uid, verificarTutorial, resetarSessao]);

  const atual = PASSOS[passo] ?? PASSOS[0];

  useEffect(() => {
    if (!aberto || !user) return;
    if (atual.rota) {
      router.navigate(atual.rota);
    }
    let ativo = true;
    const timer = setTimeout(() => {
      void measureTarget(atual.targetId).then((r) => {
        if (ativo) setMedida({ passo, rect: r });
      });
    }, 240);

    return () => {
      ativo = false;
      clearTimeout(timer);
    };
  }, [aberto, user, passo, atual.rota, atual.targetId, router, measureTarget, winW, winH]);

  if (!user || !aberto) return null;

  const rect = medida.passo === passo ? medida.rect : null;

  const ehPrimeiro = passo === 0;
  const ehUltimo = passo === PASSOS.length - 1;

  const safeTop = Math.max(12, insets.top + 8);
  const safeBottom = Math.max(16, insets.bottom + 14);
  const margemLateral = isDesktop ? 24 : 12;

  const pad = 6;
  const hasHole =
    !!rect &&
    rect.width > 0 &&
    rect.height > 0 &&
    rect.y < winH - safeBottom - 20 &&
    rect.y + rect.height > safeTop;

  const hx = hasHole ? Math.max(4, rect!.x - pad) : 0;
  const hy = hasHole ? Math.max(safeTop, rect!.y - pad) : 0;
  const hw = hasHole ? Math.min(winW - hx - 4, rect!.width + pad * 2) : 0;
  const hh = hasHole ? Math.min(winH - hy - safeBottom, rect!.height + pad * 2) : 0;

  // Calcula espaco real livre acima e abaixo do destaque para nunca cortar o card no celular
  const espacoAcima = hy - safeTop - 10;
  const espacoAbaixo = winH - safeBottom - (hy + hh) - 10;
  const minCardHeight = 250;

  let containerPosStyle: ViewStyle;
  let cardMaxHeight = winH - safeTop - safeBottom;

  if (!hasHole) {
    containerPosStyle = {
      flex: 1,
      justifyContent: 'center',
      paddingTop: safeTop,
      paddingBottom: safeBottom,
      paddingHorizontal: margemLateral,
    };
  } else if (espacoAbaixo >= minCardHeight && espacoAbaixo >= espacoAcima) {
    cardMaxHeight = espacoAbaixo;
    containerPosStyle = {
      position: 'absolute',
      top: hy + hh + 10,
      left: margemLateral,
      right: margemLateral,
    };
  } else if (espacoAcima >= minCardHeight) {
    cardMaxHeight = espacoAcima;
    containerPosStyle = {
      position: 'absolute',
      bottom: winH - hy + 10,
      left: margemLateral,
      right: margemLateral,
    };
  } else {
    // Quando o elemento destacado ocupa quase toda a tela no celular, ancora na base respeitando a SafeArea
    cardMaxHeight = Math.min(340, winH - safeTop - safeBottom - 16);
    containerPosStyle = {
      position: 'absolute',
      bottom: safeBottom,
      left: margemLateral,
      right: margemLateral,
    };
  }

  return (
    <Modal
      visible={aberto}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => void fecharTutorial(user.uid)}>
      <View style={styles.root}>
        {hasHole ? (
          <>
            <View style={[styles.dim, { top: 0, left: 0, right: 0, height: hy }]} />
            <View style={[styles.dim, { top: hy + hh, left: 0, right: 0, bottom: 0 }]} />
            <View style={[styles.dim, { top: hy, left: 0, width: hx, height: hh }]} />
            <View style={[styles.dim, { top: hy, left: hx + hw, right: 0, height: hh }]} />
            <View
              pointerEvents="none"
              style={[
                styles.spotlightBorder,
                { left: hx, top: hy, width: hw, height: hh, borderColor: t.primary },
              ]}
            />
          </>
        ) : (
          <View style={[styles.dim, StyleSheet.absoluteFill]} />
        )}

        <View style={[styles.cardWrap, containerPosStyle]}>
          <View
            style={[
              styles.card,
              {
                maxHeight: cardMaxHeight,
                backgroundColor: t.backgroundElement,
                borderColor: t.primary,
                padding: isDesktop ? 18 : 14,
              },
            ]}>
            <View style={styles.header}>
              <View style={[styles.iconBadge, { backgroundColor: t.primary }]}>
                <Ionicons name={atual.icone} size={20} color={t.onPrimary} />
              </View>
              <View style={{ flex: 1 }}>
                <Label style={{ marginBottom: 1, color: t.primary }}>
                  Passo {passo + 1} de {PASSOS.length}
                </Label>
                <Text
                  numberOfLines={2}
                  style={{
                    color: t.text,
                    fontFamily: Fonts.serif,
                    fontSize: isDesktop ? 18 : 16,
                    fontWeight: '700',
                  }}>
                  {atual.titulo}
                </Text>
              </View>
              <Pressable
                onPress={() => void fecharTutorial(user.uid)}
                hitSlop={10}
                style={{ padding: 4 }}>
                <Ionicons name="close" size={22} color={t.textSecondary} />
              </Pressable>
            </View>

            <Txt style={{ fontSize: 12.5, color: t.textSecondary }}>{atual.subtitulo}</Txt>

            <ScrollView
              style={{ flexShrink: 1 }}
              showsVerticalScrollIndicator
              contentContainerStyle={styles.dicasList}>
              {atual.dicas.map((dica, idx) => (
                <View
                  key={idx}
                  style={[styles.dicaRow, { backgroundColor: t.backgroundSelected, borderColor: t.border }]}>
                  <Ionicons name="checkmark-circle" size={16} color={t.primary} style={{ marginTop: 2 }} />
                  <Txt style={{ flex: 1, fontSize: 13, lineHeight: 18 }}>{dica}</Txt>
                </View>
              ))}
            </ScrollView>

            <View style={styles.dotsRow}>
              {PASSOS.map((_, idx) => (
                <Pressable
                  key={idx}
                  hitSlop={6}
                  onPress={() => setPasso(idx)}
                  style={[
                    styles.dot,
                    {
                      backgroundColor: idx === passo ? t.primary : t.border,
                      width: idx === passo ? 18 : 7,
                    },
                  ]}
                />
              ))}
            </View>

            <View style={styles.footer}>
              {ehPrimeiro ? (
                <Button
                  title="Pular"
                  variant="ghost"
                  onPress={() => void fecharTutorial(user.uid)}
                />
              ) : (
                <Button
                  title="Anterior"
                  variant="ghost"
                  onPress={() => setPasso(Math.max(0, passo - 1))}
                />
              )}

              <View style={{ flex: 1 }} />

              {ehUltimo ? (
                <Pressable
                  onPress={() => void fecharTutorial(user.uid)}
                  style={[styles.primaryBtn, { backgroundColor: t.primary }]}>
                  <Text style={{ color: t.onPrimary, fontWeight: '800', fontSize: 13.5 }}>
                    Concluir
                  </Text>
                  <Ionicons name="checkmark" size={16} color={t.onPrimary} />
                </Pressable>
              ) : (
                <Pressable
                  onPress={() => setPasso(Math.min(PASSOS.length - 1, passo + 1))}
                  style={[styles.primaryBtn, { backgroundColor: t.primary }]}>
                  <Text style={{ color: t.onPrimary, fontWeight: '800', fontSize: 13.5 }}>
                    Próximo
                  </Text>
                  <Ionicons name="arrow-forward" size={16} color={t.onPrimary} />
                </Pressable>
              )}
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  dim: {
    position: 'absolute',
    backgroundColor: 'rgba(5, 8, 15, 0.76)',
  },
  spotlightBorder: {
    position: 'absolute',
    borderRadius: 14,
    borderWidth: 2,
  },
  cardWrap: {
    alignItems: 'center',
  },
  card: {
    width: '100%',
    maxWidth: 460,
    borderRadius: 20,
    borderWidth: 1.5,
    gap: 8,
    elevation: 12,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dicasList: { gap: 6 },
  dicaRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    marginTop: 2,
  },
  dot: { height: 7, borderRadius: 4 },
  footer: { flexDirection: 'row', alignItems: 'center', paddingTop: 2 },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 12,
  },
});
