import { Ionicons } from '@expo/vector-icons';
import { Tabs, router, useLocalSearchParams, usePathname } from 'expo-router';
import { useEffect } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  Share,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DiceRollerOverlay } from '@/components/DiceRollerOverlay';
import { IconButton } from '@/components/ficha-ui';
import { DesktopBreakpoint, Fonts, MaxContentWidth, MaxDesktopWidth } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuthStore } from '@/store/useAuthStore';
import { useFichaStore } from '@/store/useFichaStore';
import {
  confirmarExclusaoFicha,
  serializarFichaJson,
  useFichasListStore,
} from '@/store/useFichasListStore';
import { imprimirOuExportarFicha } from '@/utils/exportarPdfHtml';

export default function FichaLayout() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isDesktop = width >= DesktopBreakpoint;
  const t = useTheme();
  const uid = useAuthStore((s) => s.user!.uid);
  const isLocalGuest = useAuthStore((s) => !!s.user?.isLocalGuest);
  const { open, close, loading, error, ficha, readOnly } = useFichaStore();
  const remover = useFichasListStore((s) => s.remover);

  useEffect(() => {
    open(id, uid);
    return close;
  }, [id, uid, open, close]);

  if (loading || !ficha) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: t.background, padding: 24 }}>
        {error ? <Text style={{ color: t.danger, textAlign: 'center' }}>{error}</Text> : <ActivityIndicator color={t.primary} />}
      </View>
    );
  }

  const abaFicha = pathname.endsWith('/magias')
    ? 'magias'
    : pathname.endsWith('/lore')
      ? 'lore'
      : 'index';

  const irSubAba = (sub: 'index' | 'magias' | 'lore') => {
    if (sub === 'index') {
      router.navigate({ pathname: '/ficha/[id]', params: { id } });
    } else if (sub === 'magias') {
      router.navigate({ pathname: '/ficha/[id]/magias', params: { id } });
    } else {
      router.navigate({ pathname: '/ficha/[id]/lore', params: { id } });
    }
  };

  const exportarAtual = async () => {
    const json = serializarFichaJson(ficha);
    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(json);
      window.alert('JSON da ficha copiado para a área de transferência!');
      return;
    }
    await Share.share({
      title: `${ficha.titulo || 'ficha'}.json`,
      message: json,
    }).catch(() => {});
  };

  const excluirAtual = () => {
    confirmarExclusaoFicha(async () => {
      try {
        await remover(id);
        router.back();
      } catch (e) {
        Alert.alert('Erro ao excluir', (e as Error).message);
      }
    });
  };

  const subtitulo = [
    ficha.classe ? `${ficha.classe} ${ficha.nivel}` : `Nv ${ficha.nivel}`,
    ficha.subclasse,
    readOnly ? 'Somente leitura' : '',
  ]
    .filter(Boolean)
    .join(' · ');

  const subTabs = (
    <View
      style={[
        styles.segWrap,
        { backgroundColor: t.backgroundSelected },
        !isDesktop && { marginHorizontal: 12, marginTop: 10 },
      ]}>
      {(
        [
          { key: 'index', label: 'Principal' },
          { key: 'magias', label: 'Magias' },
          { key: 'lore', label: 'Lore' },
        ] as const
      ).map((st) => {
        const ativo = abaFicha === st.key;
        return (
          <Pressable
            key={st.key}
            onPress={() => irSubAba(st.key)}
            style={[
              styles.segBtn,
              ativo && { backgroundColor: t.primary },
            ]}>
            <Text
              style={{
                color: ativo ? t.onPrimary : t.textSecondary,
                fontWeight: '700',
                fontSize: 12.5,
              }}>
              {st.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: t.background }}>
      <View
        style={[
          styles.topBar,
          {
            paddingTop: insets.top,
            backgroundColor: t.backgroundElement,
            borderBottomColor: t.border,
          },
        ]}>
        <View style={[styles.topBarInner, { maxWidth: isDesktop ? MaxDesktopWidth : MaxContentWidth }]}>
          <View style={styles.leftInfo}>
            <Pressable
              onPress={() => router.back()}
              style={[styles.backBtn, { backgroundColor: t.backgroundSelected }]}>
              <Ionicons name="arrow-back" size={18} color={t.text} />
            </Pressable>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text
                numberOfLines={1}
                style={{ color: t.text, fontFamily: Fonts.serif, fontSize: isDesktop ? 17 : 15.5, fontWeight: '700' }}>
                {ficha.titulo || 'Ficha'}
              </Text>
              <Text numberOfLines={1} style={{ color: t.textSecondary, fontSize: 11 }}>
                {subtitulo}
              </Text>
            </View>
          </View>

          {isDesktop ? subTabs : null}

          <View style={styles.actionsRow}>
            <IconButton name="print-outline" size={19} onPress={() => imprimirOuExportarFicha(ficha)} />
            <IconButton name="code-slash-outline" size={19} onPress={exportarAtual} />
            {!readOnly && !isLocalGuest ? (
              <IconButton
                name="share-social-outline"
                size={19}
                onPress={() => router.push({ pathname: '/compartilhar', params: { fichaId: id } })}
              />
            ) : null}
            {!readOnly ? (
              <IconButton name="trash-outline" size={19} color={t.danger} onPress={excluirAtual} />
            ) : null}
          </View>
        </View>
      </View>

      {!isDesktop ? subTabs : null}

      <Tabs
        detachInactiveScreens={Platform.OS !== 'web'}
        screenOptions={{
          headerShown: false,
          freezeOnBlur: false,
          lazy: Platform.OS !== 'web',
          tabBarStyle: { display: 'none' },
        }}>
        <Tabs.Screen name="index" options={{ title: 'Principal' }} />
        <Tabs.Screen name="lore" options={{ title: 'Lore' }} />
        <Tabs.Screen name="magias" options={{ title: 'Magias' }} />
      </Tabs>
      <DiceRollerOverlay />
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: {
    borderBottomWidth: 1,
    zIndex: 20,
  },
  topBarInner: {
    width: '100%',
    alignSelf: 'center',
    height: 60,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  leftInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minWidth: 0,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segWrap: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 14,
    gap: 4,
  },
  segBtn: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 7,
    paddingHorizontal: 8,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 0,
    flexShrink: 0,
  },
});
