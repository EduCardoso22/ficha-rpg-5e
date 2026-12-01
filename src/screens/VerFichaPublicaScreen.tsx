import { Ionicons } from '@expo/vector-icons';
import { Image as ExpoImage } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Card, Label, SectionTitle, Txt } from '@/components/ficha-ui';
import { DesktopBreakpoint, Fonts, MaxContentWidth, MaxDesktopWidth } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { signInAsGuest } from '@/services/auth';
import { ouvirFicha } from '@/services/fichas';
import { useAuthStore } from '@/store/useAuthStore';
import { serializarFichaJson, useFichasListStore } from '@/store/useFichasListStore';
import { ATRIBUTO_NOMES, ATRIBUTOS, Ficha, PERICIAS } from '@/types/ficha';
import {
  bonusPericia,
  bonusProficiencia,
  bonusSalvaguarda,
  calcularCa,
  calcularPesoTotalKg,
  cdMagia,
  fmt,
  iniciativa,
  modificador,
  percepcaoPassiva,
} from '@/utils/calc';
import { imprimirOuExportarFicha } from '@/utils/exportarPdfHtml';

export default function VerFichaPublicaScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isDesktop = width >= DesktopBreakpoint;
  const user = useAuthStore((s) => s.user);
  const importarJson = useFichasListStore((s) => s.importarJson);

  const [ficha, setFicha] = useState<Ficha | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [clonando, setClonando] = useState(false);

  useEffect(() => {
    if (!id) return;
    const unsub = ouvirFicha(
      id,
      (dados) => {
        if (!dados) {
          setFicha(null);
          setErro('Ficha não encontrada.');
        } else {
          setFicha(dados);
          setErro(null);
        }
        setCarregando(false);
      },
      () => {
        setFicha(null);
        setErro('Esta ficha é privada ou não possui link público ativo.');
        setCarregando(false);
      },
    );
    return unsub;
  }, [id]);

  const clonarParaMinhaConta = async () => {
    if (!ficha || clonando) return;
    setClonando(true);
    try {
      let currentUser = useAuthStore.getState().user;
      if (!currentUser) {
        await signInAsGuest();
        currentUser = useAuthStore.getState().user;
      }
      if (!currentUser) {
        router.replace('/login');
        return;
      }
      const limpa: Ficha = {
        ...ficha,
        diario: [],
        publica: false,
        sharedWithEmails: [],
      };
      const novoId = await importarJson(
        currentUser.uid,
        currentUser.email ?? '',
        serializarFichaJson(limpa),
      );
      router.replace({ pathname: '/ficha/[id]', params: { id: novoId } });
    } catch (e) {
      const msg = (e as Error).message;
      if (Platform.OS === 'web' && typeof window !== 'undefined') window.alert(msg);
      else Alert.alert('Erro ao clonar', msg);
    } finally {
      setClonando(false);
    }
  };

  if (carregando) {
    return (
      <View style={[styles.center, { backgroundColor: t.background }]}>
        <ActivityIndicator color={t.primary} size="large" />
        <Txt style={{ color: t.textSecondary, marginTop: 10 }}>Carregando ficha pública...</Txt>
      </View>
    );
  }

  if (erro || !ficha) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: t.background, padding: 20 }]}>
        <Card style={{ maxWidth: 420, width: '100%', alignItems: 'center', gap: 10 }}>
          <Ionicons name="lock-closed-outline" size={38} color={t.primary} />
          <Txt serif bold style={{ fontSize: 19, textAlign: 'center' }}>
            Ficha Indisponível
          </Txt>
          <Txt style={{ color: t.textSecondary, textAlign: 'center', fontSize: 13.5 }}>
            {erro || 'Verifique se o dono da ficha ativou o Link Público de Visualização.'}
          </Txt>
          <Button
            title={user ? 'Voltar para Minhas Fichas' : 'Abrir Fichas D&D'}
            onPress={() => router.replace(user ? '/(tabs)' : '/login')}
          />
        </Card>
      </SafeAreaView>
    );
  }

  const caFinal = calcularCa(ficha);
  const razaoPv = ficha.pv.total > 0 ? ficha.pv.atual / ficha.pv.total : 0;
  const corPv = razaoPv <= 0.25 ? t.danger : razaoPv <= 0.5 ? '#38BDF8' : t.success;
  const cd = cdMagia(ficha);
  const pesoTotal = calcularPesoTotalKg(ficha.itensEquipamento);
  const capKg = Math.round((ficha.atributos.for ?? 10) * 7.5);
  const periciasProficientes = PERICIAS.filter((p) => (ficha.pericias[p.key] ?? 0) > 0);
  const temMagias =
    (ficha.conjurador?.truques?.length ?? 0) > 0 ||
    Object.values(ficha.conjurador?.magias ?? {}).some((arr) => arr.length > 0);

  return (
    <SafeAreaView edges={['left', 'right']} style={{ flex: 1, backgroundColor: t.background }}>
      {/* Barra Superior */}
      <View
        style={[
          styles.topBar,
          {
            paddingTop: insets.top,
            backgroundColor: t.backgroundElement,
            borderBottomColor: t.border,
          },
        ]}>
        <View style={[styles.topInner, { maxWidth: isDesktop ? MaxDesktopWidth : MaxContentWidth }]}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace(user ? '/(tabs)' : '/login'))}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }}>
            <View style={[styles.logoBadge, { borderColor: t.primary, backgroundColor: t.backgroundSelected }]}>
              <Image
                source={require('../../assets/images/d20-logo.png')}
                style={{ width: 22, height: 22, tintColor: t.primary }}
                resizeMode="contain"
              />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text numberOfLines={1} style={{ color: t.text, fontFamily: Fonts.serif, fontWeight: '700', fontSize: 16 }}>
                Fichas D&D
              </Text>
              <Text numberOfLines={1} style={{ color: t.primary, fontSize: 11, fontWeight: '700' }}>
                Visualização Pública ao Vivo
              </Text>
            </View>
          </Pressable>

          <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
            <Button
              title="PDF"
              icon="print-outline"
              variant="ghost"
              compact
              onPress={() => imprimirOuExportarFicha(ficha)}
            />
            <Button
              title={clonando ? '...' : 'Clonar'}
              icon="download-outline"
              compact
              disabled={clonando}
              onPress={() => void clonarParaMinhaConta()}
            />
          </View>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{
          padding: 12,
          paddingBottom: insets.bottom + 28,
          width: '100%',
          maxWidth: isDesktop ? MaxDesktopWidth : MaxContentWidth,
          alignSelf: 'center',
          gap: 12,
        }}>
        {/* HERO DO PERSONAGEM */}
        <Card accent style={{ marginBottom: 0 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={[styles.avatar, { borderColor: t.primary, backgroundColor: t.backgroundSelected }]}>
              {ficha.lore?.avatar ? (
                <ExpoImage source={{ uri: ficha.lore.avatar }} style={StyleSheet.absoluteFill} contentFit="cover" />
              ) : (
                <Text style={{ color: t.text, fontFamily: Fonts.serif, fontSize: 22, fontWeight: '700' }}>
                  {(ficha.titulo || 'SN').slice(0, 2).toUpperCase()}
                </Text>
              )}
            </View>
            <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
              <Txt serif bold style={{ fontSize: isDesktop ? 26 : 21 }}>
                {ficha.titulo || 'Herói sem Nome'}
              </Txt>
              <Txt style={{ color: t.textSecondary, fontSize: 13 }}>
                {[
                  ficha.raca,
                  ficha.classe,
                  ficha.subclasse ? `(${ficha.subclasse})` : '',
                  ficha.multiclasse,
                  ficha.antecedente,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </Txt>
            </View>
            <View style={[styles.lvlPill, { backgroundColor: t.primary }]}>
              <Text style={{ color: t.onPrimary, fontWeight: '800', fontSize: 12 }}>Nv {ficha.nivel}</Text>
            </View>
          </View>

          <View style={{ marginTop: 12, gap: 4 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Label style={{ marginBottom: 0 }}>Pontos de Vida</Label>
              <Text style={{ color: corPv, fontFamily: Fonts.mono, fontWeight: '800', fontSize: 15 }}>
                {ficha.pv.atual} / {ficha.pv.total}
                {ficha.pv.temp > 0 ? ` (+${ficha.pv.temp} temp)` : ''}
              </Text>
            </View>
            <View style={{ height: 8, borderRadius: 999, backgroundColor: t.backgroundSelected, overflow: 'hidden' }}>
              <View
                style={{
                  width: `${Math.max(0, Math.min(100, razaoPv * 100))}%`,
                  height: '100%',
                  backgroundColor: corPv,
                }}
              />
            </View>
          </View>

          <View style={styles.statsBar}>
            <View style={[styles.statBox, { backgroundColor: t.backgroundSelected }]}>
              <Label style={{ marginBottom: 0 }}>CA</Label>
              <Txt mono bold style={{ fontSize: 18 }}>{caFinal}</Txt>
            </View>
            <View style={[styles.statBox, { backgroundColor: t.backgroundSelected }]}>
              <Label style={{ marginBottom: 0 }}>Iniciativa</Label>
              <Txt mono bold style={{ fontSize: 18 }}>{fmt(iniciativa(ficha))}</Txt>
            </View>
            <View style={[styles.statBox, { backgroundColor: t.backgroundSelected }]}>
              <Label style={{ marginBottom: 0 }}>Desloc.</Label>
              <Txt mono bold style={{ fontSize: 18 }}>{ficha.deslocamento}m</Txt>
            </View>
            <View style={[styles.statBox, { backgroundColor: t.backgroundSelected }]}>
              <Label style={{ marginBottom: 0 }}>Prof.</Label>
              <Txt mono bold style={{ fontSize: 18 }}>{fmt(bonusProficiencia(ficha.nivel))}</Txt>
            </View>
            <View style={[styles.statBox, { backgroundColor: t.backgroundSelected }]}>
              <Label style={{ marginBottom: 0 }}>Percep. P.</Label>
              <Txt mono bold style={{ fontSize: 18 }}>{percepcaoPassiva(ficha)}</Txt>
            </View>
            {cd > 0 ? (
              <View style={[styles.statBox, { backgroundColor: t.backgroundSelected }]}>
                <Label style={{ marginBottom: 0 }}>CD Magia</Label>
                <Txt mono bold style={{ fontSize: 18 }}>{cd}</Txt>
              </View>
            ) : null}
          </View>
        </Card>

        {/* ATRIBUTOS */}
        <View style={styles.attrGrid}>
          {ATRIBUTOS.map((k) => {
            const val = ficha.atributos[k] ?? 10;
            const mod = modificador(val);
            return (
              <View
                key={k}
                style={[
                  styles.attrCard,
                  { backgroundColor: t.backgroundElement, borderColor: mod >= 3 ? t.primary : t.border },
                ]}>
                <Text style={{ color: t.textSecondary, fontSize: 10, fontWeight: '700', textTransform: 'uppercase' }}>
                  {ATRIBUTO_NOMES[k]}
                </Text>
                <Text style={{ color: mod < 0 ? t.danger : t.text, fontFamily: Fonts.serif, fontSize: 26, fontWeight: '900' }}>
                  {fmt(mod)}
                </Text>
                <Text style={{ color: t.textSecondary, fontFamily: Fonts.mono, fontSize: 12, fontWeight: '700' }}>
                  {val}
                </Text>
              </View>
            );
          })}
        </View>

        <View style={isDesktop ? styles.cols2 : { gap: 12 }}>
          <View style={isDesktop ? { flex: 1, gap: 12 } : { gap: 12 }}>
            {/* SALVAGUARDAS E PERICIAS */}
            <Card style={{ marginBottom: 0 }}>
              <SectionTitle>Salvaguardas e Perícias</SectionTitle>
              <Label>Testes de Resistência</Label>
              <View style={styles.chipsWrap}>
                {ATRIBUTOS.map((k) => {
                  const prof = !!ficha.salvaguardas[k];
                  return (
                    <View
                      key={k}
                      style={[
                        styles.skillChip,
                        {
                          borderColor: prof ? t.primary : t.border,
                          backgroundColor: prof ? t.backgroundSelected : 'transparent',
                        },
                      ]}>
                      <Txt bold={prof} style={{ fontSize: 12.5 }}>
                        {ATRIBUTO_NOMES[k].slice(0, 3).toUpperCase()} {fmt(bonusSalvaguarda(ficha, k))}
                      </Txt>
                    </View>
                  );
                })}
              </View>

              {periciasProficientes.length > 0 ? (
                <View style={{ marginTop: 10 }}>
                  <Label>Perícias Treinadas</Label>
                  <View style={styles.chipsWrap}>
                    {periciasProficientes.map((p) => (
                      <View
                        key={p.key}
                        style={[styles.skillChip, { borderColor: t.primary, backgroundColor: t.backgroundSelected }]}>
                        <Txt bold style={{ fontSize: 12.5 }}>
                          {p.nome} {fmt(bonusPericia(ficha, p.key))}
                        </Txt>
                      </View>
                    ))}
                  </View>
                </View>
              ) : null}
            </Card>

            {/* ATAQUES */}
            {(ficha.ataques?.length ?? 0) > 0 ? (
              <Card style={{ marginBottom: 0 }}>
                <SectionTitle>Ataques e Magias Rápidas</SectionTitle>
                <View style={{ gap: 8 }}>
                  {ficha.ataques.map((a) => (
                    <View key={a.id} style={[styles.listItem, { borderColor: t.border, backgroundColor: t.input }]}>
                      <View style={{ flex: 1 }}>
                        <Txt bold>{a.nome}</Txt>
                        <Text style={{ color: t.textSecondary, fontSize: 12 }}>
                          {[a.tipoDano, a.alcance].filter(Boolean).join(' · ')}
                        </Text>
                      </View>
                      <Txt mono bold style={{ color: t.primary }}>
                        {a.bonus} · {a.dano}
                      </Txt>
                    </View>
                  ))}
                </View>
              </Card>
            ) : null}

            {/* EQUIPAMENTOS */}
            {(ficha.itensEquipamento?.length ?? 0) > 0 ? (
              <Card style={{ marginBottom: 0 }}>
                <SectionTitle
                  right={
                    <Label style={{ marginBottom: 0 }}>
                      Peso: {pesoTotal}/{capKg} kg
                    </Label>
                  }>
                  Equipamento
                </SectionTitle>
                <View style={{ gap: 6 }}>
                  {(ficha.itensEquipamento ?? []).map((it) => (
                    <View key={it.id} style={[styles.listItem, { borderColor: t.border, backgroundColor: t.input }]}>
                      <View style={{ flex: 1 }}>
                        <Txt bold style={{ fontSize: 14 }}>
                          {it.nome} {it.qtd && it.qtd !== '1' ? `(x${it.qtd})` : ''}
                        </Txt>
                        {it.descricao ? (
                          <Text style={{ color: t.textSecondary, fontSize: 12 }}>{it.descricao}</Text>
                        ) : null}
                      </View>
                      {it.equipado ? (
                        <Text style={{ color: t.primary, fontSize: 11, fontWeight: '700' }}>Equipado</Text>
                      ) : null}
                    </View>
                  ))}
                </View>
              </Card>
            ) : null}
          </View>

          <View style={isDesktop ? { flex: 1, gap: 12 } : { gap: 12 }}>
            {/* HABILIDADES E TRACOS */}
            {(ficha.caracteristicas?.length ?? 0) > 0 ? (
              <Card style={{ marginBottom: 0 }}>
                <SectionTitle>Habilidades, Traços e Talentos</SectionTitle>
                <View style={{ gap: 8 }}>
                  {(ficha.caracteristicas ?? []).map((c) => (
                    <View key={c.id} style={[styles.traitBox, { borderColor: t.border, backgroundColor: t.input }]}>
                      <Txt bold style={{ fontSize: 14.5 }}>{c.nome}</Txt>
                      {c.origem ? <Label style={{ color: t.primary, marginBottom: 2 }}>{c.origem}</Label> : null}
                      {c.descricao ? (
                        <Txt style={{ fontSize: 13, lineHeight: 19, color: t.textSecondary }}>{c.descricao}</Txt>
                      ) : null}
                    </View>
                  ))}
                </View>
              </Card>
            ) : null}

            {/* GRIMORIO DE MAGIAS */}
            {temMagias ? (
              <Card style={{ marginBottom: 0 }}>
                <SectionTitle>Grimório de Magias</SectionTitle>
                {(ficha.conjurador.truques?.length ?? 0) > 0 ? (
                  <View style={{ marginBottom: 8 }}>
                    <Label style={{ color: t.primary }}>Truques</Label>
                    <Txt style={{ fontSize: 13.5 }}>
                      {ficha.conjurador.truques.map((m) => m.nome).join(', ')}
                    </Txt>
                  </View>
                ) : null}
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((nv) => {
                  const lista = ficha.conjurador.magias?.[String(nv)] ?? [];
                  if (lista.length === 0) return null;
                  const slot = ficha.conjurador.slots?.[String(nv)];
                  return (
                    <View key={nv} style={{ marginBottom: 8 }}>
                      <Label style={{ color: t.primary }}>
                        {nv}o Círculo {slot?.total ? `(${slot.total - slot.usados}/${slot.total} espaços)` : ''}
                      </Label>
                      <Txt style={{ fontSize: 13.5 }}>{lista.map((m) => m.nome).join(', ')}</Txt>
                    </View>
                  );
                })}
              </Card>
            ) : null}

            {/* HISTORIA E PERSONALIDADE */}
            {ficha.lore?.historia || ficha.personalidade?.tracos ? (
              <Card style={{ marginBottom: 0 }}>
                <SectionTitle>Personalidade e História</SectionTitle>
                {ficha.personalidade?.tracos ? (
                  <Txt style={{ fontSize: 13.5, marginBottom: 6 }}>
                    <Txt bold>Traços: </Txt>
                    {ficha.personalidade.tracos}
                  </Txt>
                ) : null}
                {ficha.personalidade?.ideais ? (
                  <Txt style={{ fontSize: 13.5, marginBottom: 6 }}>
                    <Txt bold>Ideais: </Txt>
                    {ficha.personalidade.ideais}
                  </Txt>
                ) : null}
                {ficha.lore?.historia ? (
                  <Txt style={{ fontSize: 13.5, lineHeight: 20, color: t.textSecondary }}>
                    {ficha.lore.historia}
                  </Txt>
                ) : null}
              </Card>
            ) : null}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  topBar: { borderBottomWidth: 1, zIndex: 10 },
  topInner: {
    width: '100%',
    alignSelf: 'center',
    height: 58,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  logoBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatar: {
    width: 58,
    height: 58,
    borderRadius: 16,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  lvlPill: {
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 4,
  },
  statsBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  statBox: {
    flex: 1,
    minWidth: 76,
    borderRadius: 12,
    paddingVertical: 8,
    alignItems: 'center',
  },
  attrGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  attrCard: {
    width: '31%',
    minWidth: 92,
    flexGrow: 1,
    borderWidth: 1.5,
    borderRadius: 14,
    paddingVertical: 8,
    alignItems: 'center',
  },
  cols2: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  skillChip: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 9, paddingVertical: 5 },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  traitBox: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
  },
});
