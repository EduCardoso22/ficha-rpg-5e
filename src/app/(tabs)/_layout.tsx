import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Tabs, router, usePathname } from 'expo-router';
import { Image, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { UserMenuButton } from '@/components/UserMenuButton';
import { DesktopBreakpoint, Fonts, MaxDesktopWidth } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useDiceStore } from '@/store/useDiceStore';

const NAV_ITEMS = [
  { key: 'index', path: '/(tabs)' as const, labelDesktop: 'Galeria de Heróis', labelMobile: 'Minhas Fichas', subMobile: 'Salão da Companhia' },
  { key: 'mesa', path: '/(tabs)/mesa' as const, labelDesktop: 'Mesa de RPG', labelMobile: 'Mesa de RPG', subMobile: 'Combate, Loot e Escudo' },
  { key: 'compendio', path: '/(tabs)/compendio' as const, labelDesktop: 'Compêndio & Guias', labelMobile: 'Compêndio', subMobile: '5etools + Guias' },
  { key: 'perfil', path: '/(tabs)/perfil' as const, labelDesktop: 'Perfil e Temas', labelMobile: 'Perfil e Temas', subMobile: 'Configurações da conta' },
];

export default function MainTabsLayout() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const { width } = useWindowDimensions();
  const isDesktop = width >= DesktopBreakpoint;
  const codigoMesa = useDiceStore((s) => s.codigoMesa);

  const abaAtiva = pathname.includes('/mesa')
    ? 'mesa'
    : pathname.includes('/compendio')
      ? 'compendio'
      : pathname.includes('/perfil')
        ? 'perfil'
        : 'index';

  const metaMobile = NAV_ITEMS.find((i) => i.key === abaAtiva) ?? NAV_ITEMS[0];

  return (
    <View style={{ flex: 1, backgroundColor: t.background }}>
      {/* Topbar Atmosférica Santuário Noturno */}
      <View
        style={[
          styles.headerWrap,
          {
            paddingTop: insets.top,
            backgroundColor: t.backgroundElement,
            borderBottomColor: t.border,
          },
        ]}>
        <View style={[styles.headerInner, { maxWidth: isDesktop ? MaxDesktopWidth : undefined }]}>
          <View style={styles.brandRow}>
            <View
              style={[
                styles.d20Badge,
                { borderColor: t.primary, backgroundColor: t.backgroundSelected },
              ]}>
              <Image
                source={require('../../../assets/images/d20-logo.png')}
                style={{ width: 24, height: 24, tintColor: t.primary }}
                resizeMode="contain"
              />
            </View>
            <View>
              <Text style={[styles.brandTitle, { color: t.text, fontFamily: Fonts.serif }]}>
                {isDesktop ? 'Fichas D&D' : metaMobile.labelMobile}
              </Text>
              {!isDesktop ? (
                <Text style={{ color: t.textSecondary, fontSize: 11 }}>
                  {abaAtiva === 'index' && codigoMesa ? `Sala ativa: ${codigoMesa}` : metaMobile.subMobile}
                </Text>
              ) : null}
            </View>
          </View>

          {isDesktop ? (
            <View style={styles.desktopNav}>
              {NAV_ITEMS.map((item) => {
                const ativo = abaAtiva === item.key;
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => router.navigate(item.path)}
                    style={[
                      styles.navPill,
                      ativo && { backgroundColor: t.primary },
                    ]}>
                    <Text
                      style={{
                        color: ativo ? t.onPrimary : t.textSecondary,
                        fontWeight: '700',
                        fontSize: 13,
                      }}>
                      {item.labelDesktop}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}

          <View style={styles.rightRow}>
            {isDesktop && codigoMesa ? (
              <View
                style={[
                  styles.mesaBadge,
                  { borderColor: t.border, backgroundColor: t.backgroundSelected },
                ]}>
                <View style={[styles.onlineDot, { backgroundColor: t.success }]} />
                <Text style={{ color: t.text, fontSize: 12, fontWeight: '700' }}>
                  {codigoMesa}
                </Text>
              </View>
            ) : null}
            <UserMenuButton />
          </View>
        </View>
      </View>

      <Tabs
        detachInactiveScreens={Platform.OS !== 'web'}
        screenOptions={{
          headerShown: false,
          freezeOnBlur: false,
          lazy: Platform.OS !== 'web',
          tabBarStyle: isDesktop
            ? { display: 'none' }
            : {
                backgroundColor: t.backgroundElement,
                borderTopColor: t.border,
                height: 58 + insets.bottom,
                paddingBottom: Math.max(6, insets.bottom),
                paddingTop: 6,
              },
          tabBarActiveTintColor: t.primary,
          tabBarInactiveTintColor: t.textSecondary,
          tabBarLabelStyle: { fontWeight: '700', fontSize: 11 },
        }}>
        <Tabs.Screen
          name="index"
          options={{
            title: 'Fichas',
            tabBarIcon: ({ color, size }) => (
              <MaterialCommunityIcons name="dice-d20" color={color as string} size={size} />
            ),
          }}
        />
        <Tabs.Screen
          name="mesa"
          options={{
            title: 'Mesa',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="shield-half" color={color as string} size={size} />
            ),
          }}
        />
        <Tabs.Screen
          name="compendio"
          options={{
            title: 'Compêndio',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="book" color={color as string} size={size} />
            ),
          }}
        />
        <Tabs.Screen
          name="perfil"
          options={{
            title: 'Perfil',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="person" color={color as string} size={size} />
            ),
          }}
        />
      </Tabs>
    </View>
  );
}

const styles = StyleSheet.create({
  headerWrap: {
    borderBottomWidth: 1,
    zIndex: 20,
  },
  headerInner: {
    width: '100%',
    alignSelf: 'center',
    height: 60,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  d20Badge: {
    width: 36,
    height: 36,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: { fontSize: 18, fontWeight: '700' },
  desktopNav: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  navPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
  },
  rightRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  mesaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  onlineDot: { width: 7, height: 7, borderRadius: 4 },
});
