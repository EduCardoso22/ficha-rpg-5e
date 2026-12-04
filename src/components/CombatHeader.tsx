import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';

import { StepperModal } from '@/components/StepperModal';
import { Button, Label, NumInput, SectionTitle, Txt, useReadOnly } from '@/components/ficha-ui';
import { DesktopBreakpoint, Fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { alterarPv } from '@/store/acoesFicha';
import { useDiceStore } from '@/store/useDiceStore';
import { setField, useField } from '@/store/useFichaStore';
import { ArmaduraConfig, ArmaduraModo, AtributoKey, CONDICOES_5E } from '@/types/ficha';
import { calcularCa, fmt, modificador } from '@/utils/calc';

const PRESETS_ARMADURA: {
  id: string;
  label: string;
  modo: ArmaduraModo;
  base: number;
}[] = [
  { id: 'manual', label: 'Manual (Valor Fixo)', modo: 'manual', base: 10 },
  { id: 'sem_armadura', label: 'Sem Armadura (10 + DES)', modo: 'sem_armadura', base: 10 },
  { id: 'couro', label: 'Leve: Couro (11 + DES)', modo: 'leve', base: 11 },
  { id: 'couro_batido', label: 'Leve: Couro Batido (12 + DES)', modo: 'leve', base: 12 },
  { id: 'arcana', label: 'Armadura Arcana (13 + DES)', modo: 'armadura_arcana', base: 13 },
  { id: 'camisao', label: 'Média: Camisão (13 + DES máx 2)', modo: 'media', base: 13 },
  { id: 'peitoral', label: 'Média: Peitoral / Brunea (14 + DES máx 2)', modo: 'media', base: 14 },
  { id: 'meia', label: 'Média: Meia-Armadura (15 + DES máx 2)', modo: 'media', base: 15 },
  { id: 'malha', label: 'Pesada: Cota de Malha (16)', modo: 'pesada', base: 16 },
  { id: 'talas', label: 'Pesada: Talas (17)', modo: 'pesada', base: 17 },
  { id: 'placas', label: 'Pesada: Placas (18)', modo: 'pesada', base: 18 },
  { id: 'barbaro', label: 'Bárbaro: s/ Armadura (10 + DES + CON)', modo: 'barbaro', base: 10 },
  { id: 'monge', label: 'Monge: s/ Armadura (10 + DES + SAB)', modo: 'monge', base: 10 },
];

function BotaoPv({
  icone,
  cor,
  compact,
  onPress,
  onLongPress,
  disabled,
}: {
  icone: 'remove' | 'add';
  cor: string;
  compact?: boolean;
  onPress: () => void;
  onLongPress: () => void;
  disabled: boolean;
}) {
  const t = useTheme();
  const sz = compact ? 42 : 50;
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      disabled={disabled}
      hitSlop={6}
      style={({ pressed }) => [
        styles.pvBtn,
        {
          width: sz,
          height: sz,
          borderRadius: sz / 2,
          borderColor: cor,
          backgroundColor: pressed ? cor : 'transparent',
          opacity: disabled ? 0.4 : 1,
        },
      ]}>
      {({ pressed }) => <Ionicons name={icone} size={compact ? 24 : 28} color={pressed ? t.background : cor} />}
    </Pressable>
  );
}

/** Painel fixo no topo da aba Principal: PV (+/−), CA, Iniciativa (clicável para rolar), Inspiração, Concentração e Condições. */
export function CombatHeader() {
  const t = useTheme();
  const ro = useReadOnly();
  const { width } = useWindowDimensions();
  const isDesktop = width >= DesktopBreakpoint;
  const pv = useField<{ atual: number; total: number; temp: number }>('pv');
  const ca = useField<number>('ca');
  const atributos = useField<Record<AtributoKey, number>>('atributos');
  const armaduraConfig = useField<ArmaduraConfig | undefined>('armaduraConfig');
  const des = atributos?.des ?? 10;
  const extra = useField<number>('iniciativaExtra');
  const inspiracao = useField<boolean>('inspiracao') ?? false;
  const concentrando = useField<string>('concentrando') ?? '';
  const condicoes = useField<string[]>('condicoes') ?? [];
  const exaustao = useField<number>('exaustao') ?? 0;

  const [editaPv, setEditaPv] = useState(false);
  const [editaCa, setEditaCa] = useState(false);
  const [editaIni, setEditaIni] = useState(false);
  const [modalStatus, setModalStatus] = useState(false);
  const rolarD20 = useDiceStore((s) => s.rolarD20);

  const caExibida = calcularCa({ ca, atributos, armaduraConfig });
  const cfgAtual: ArmaduraConfig = armaduraConfig ?? {
    modo: 'manual',
    baseArmadura: ca,
    escudo: false,
    bonusExtra: 0,
  };

  const atualizarArmaduraConfig = (patch: Partial<ArmaduraConfig>) => {
    const novaCfg: ArmaduraConfig = { ...cfgAtual, ...patch };
    setField('armaduraConfig', novaCfg);
    if (novaCfg.modo !== 'manual') {
      const novoValor = calcularCa({ ca, atributos, armaduraConfig: novaCfg });
      setField('ca', novoValor);
    }
  };

  const razao = pv.total > 0 ? pv.atual / pv.total : 0;
  const corPv = razao <= 0.25 ? t.danger : razao <= 0.5 ? '#38BDF8' : t.success;
  const ini = modificador(des) + extra;

  const toggleCondicao = (c: string) => {
    const nova = condicoes.includes(c) ? condicoes.filter((x) => x !== c) : [...condicoes, c];
    setField('condicoes', nova);
  };

  return (
    <View
      style={[
        styles.wrap,
        {
          backgroundColor: t.backgroundElement,
          borderColor: t.border,
          borderRadius: 18,
          marginHorizontal: 12,
          marginTop: 10,
        },
      ]}>
      <View style={isDesktop ? styles.desktopHeroRow : undefined}>
        {/* PV */}
        <View style={isDesktop ? { flex: 1.1 } : undefined}>
          <View style={styles.pvRow}>
            <BotaoPv icone="remove" cor={t.danger} compact={!isDesktop} disabled={ro} onPress={() => alterarPv(-1)} onLongPress={() => alterarPv(-5)} />
            <Pressable
              disabled={ro}
              onPress={() => setEditaPv(true)}
              style={({ pressed }) => [
                {
                  flex: 1,
                  alignItems: 'center',
                  minWidth: 0,
                  borderRadius: 12,
                  paddingVertical: 2,
                  backgroundColor: pressed ? t.backgroundSelected : 'transparent',
                },
              ]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Label style={{ marginBottom: 0 }}>Pontos de Vida</Label>
                {!ro ? <Ionicons name="create-outline" size={11} color={t.textSecondary} /> : null}
              </View>
              <Text style={{ color: corPv, fontFamily: Fonts.mono, fontSize: isDesktop ? 34 : 28, fontWeight: '900', lineHeight: isDesktop ? 40 : 33 }}>
                {pv.atual}
                <Text style={{ color: t.textSecondary, fontSize: isDesktop ? 18 : 16, fontWeight: '700' }}>/{pv.total}</Text>
              </Text>
              {pv.temp > 0 ? <Text style={{ color: t.primary, fontWeight: '700', fontSize: 11.5 }}>+{pv.temp} temp.</Text> : null}
            </Pressable>
            <BotaoPv icone="add" cor={t.success} compact={!isDesktop} disabled={ro} onPress={() => alterarPv(1)} onLongPress={() => alterarPv(5)} />
          </View>
          <View style={[styles.barra, { backgroundColor: t.backgroundSelected }]}>
            <View style={{ width: `${Math.max(0, Math.min(100, razao * 100))}%`, height: '100%', backgroundColor: corPv }} />
          </View>
        </View>

        {/* CA e Iniciativa */}
        <View style={[styles.statsRow, isDesktop && { flex: 0.9, marginTop: 0 }]}>
          <Pressable
            disabled={ro}
            onPress={() => setEditaCa(true)}
            style={({ pressed }) => [styles.stat, { backgroundColor: pressed ? t.backgroundSelected : 'transparent' }]}>
            <View style={isDesktop ? styles.shield : styles.shieldCompact}>
              <Ionicons name="shield" size={isDesktop ? 62 : 48} color={t.primary} />
              <Text style={[styles.shieldTxt, !isDesktop && { fontSize: 19, top: 13 }, { color: t.onPrimary }]}>{caExibida}</Text>
            </View>
            <Label style={{ marginBottom: 0, fontSize: 10 }}>
              {cfgAtual.modo === 'manual' ? 'CA' : 'CA (Auto)'}
            </Label>
          </Pressable>

          <View style={{ alignItems: 'center' }}>
            <Pressable
              onPress={() => rolarD20('Iniciativa', ini)}
              onLongPress={() => !ro && setEditaIni(true)}
              style={({ pressed }) => [styles.stat, { backgroundColor: pressed ? t.backgroundSelected : 'transparent' }]}>
              <View style={[styles.ini, !isDesktop && styles.iniCompact, { borderColor: t.primary }]}>
                <Ionicons name="flash" size={isDesktop ? 16 : 14} color={t.primary} />
                <Text style={{ color: t.text, fontSize: isDesktop ? 26 : 20, fontWeight: '900', fontFamily: Fonts.mono }}>{fmt(ini)}</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <MaterialCommunityIcons name="dice-d20-outline" size={12} color={t.primary} />
                <Label style={{ marginBottom: 0, fontSize: 10 }}>Iniciativa</Label>
              </View>
            </Pressable>
          </View>
        </View>
      </View>

      {/* Barra rápida de Inspiração, Concentração e Condições */}
      <View style={styles.statusRow}>
        <Pressable
          disabled={ro}
          onPress={() => setField('inspiracao', !inspiracao)}
          style={[
            styles.statusChip,
            {
              borderColor: inspiracao ? t.primary : t.border,
              backgroundColor: inspiracao ? t.primary : 'transparent',
            },
          ]}>
          <Ionicons name={inspiracao ? 'star' : 'star-outline'} size={13} color={inspiracao ? t.onPrimary : t.textSecondary} />
          <Text style={{ fontSize: 11.5, fontWeight: '700', color: inspiracao ? t.onPrimary : t.text }}>
            Inspiração
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setModalStatus(true)}
          style={[
            styles.statusChip,
            {
              borderColor: concentrando ? t.primary : t.border,
              backgroundColor: concentrando ? t.primary : 'transparent',
            },
          ]}>
          <Ionicons name="sparkles" size={13} color={concentrando ? t.onPrimary : t.textSecondary} />
          <Text
            numberOfLines={1}
            style={{ fontSize: 11.5, fontWeight: '700', color: concentrando ? t.onPrimary : t.text, maxWidth: 120 }}>
            {concentrando ? `Conc: ${concentrando}` : 'Concentração'}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setModalStatus(true)}
          style={[
            styles.statusChip,
            {
              borderColor: condicoes.length > 0 || exaustao > 0 ? t.danger : t.border,
              backgroundColor: condicoes.length > 0 || exaustao > 0 ? t.danger : 'transparent',
              maxWidth: '100%',
            },
          ]}>
          <Ionicons
            name="warning-outline"
            size={13}
            color={condicoes.length > 0 || exaustao > 0 ? '#fff' : t.textSecondary}
          />
          <Text
            numberOfLines={1}
            style={{
              fontSize: 11.5,
              fontWeight: '700',
              color: condicoes.length > 0 || exaustao > 0 ? '#fff' : t.text,
              flexShrink: 1,
            }}>
            {condicoes.length > 0 || exaustao > 0
              ? `${condicoes.join(', ')}${exaustao > 0 ? ` · Exaustão ${exaustao}` : ''}`
              : 'Condições'}
          </Text>
        </Pressable>
      </View>

      {/* Modal de Edição de Pontos de Vida (Máxima, Atual e Temporária) */}
      <Modal visible={editaPv} transparent animationType="fade" onRequestClose={() => setEditaPv(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setEditaPv(false)}>
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={[styles.modalCard, { backgroundColor: t.backgroundElement, borderColor: t.border }]}>
            <SectionTitle>Editar Pontos de Vida</SectionTitle>

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Label>Vida Máxima</Label>
                <NumInput
                  value={pv.total}
                  min={1}
                  max={9999}
                  editable={!ro}
                  onChange={(novoTotal) => {
                    setField('pv.total', novoTotal);
                    if (pv.atual > novoTotal) {
                      setField('pv.atual', novoTotal);
                    }
                  }}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Label>Vida Atual</Label>
                <NumInput
                  value={pv.atual}
                  min={0}
                  max={Math.max(pv.total, 9999)}
                  editable={!ro}
                  onChange={(n) => setField('pv.atual', Math.min(n, pv.total))}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Label>PV Temp.</Label>
                <NumInput
                  value={pv.temp}
                  min={0}
                  max={999}
                  editable={!ro}
                  onChange={(n) => setField('pv.temp', n)}
                />
              </View>
            </View>

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
              {[-10, -5, 5, 10].map((d) => (
                <Pressable
                  key={d}
                  disabled={ro}
                  onPress={() => alterarPv(d)}
                  style={[
                    styles.statusChip,
                    {
                      flex: 1,
                      justifyContent: 'center',
                      borderColor: d < 0 ? t.danger : t.success,
                      backgroundColor: t.backgroundSelected,
                    },
                  ]}>
                  <Txt mono bold style={{ color: d < 0 ? t.danger : t.success, fontSize: 13 }}>
                    {d > 0 ? `+${d}` : d}
                  </Txt>
                </Pressable>
              ))}
            </View>

            <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
              <Button
                title="Encher PV"
                icon="heart-outline"
                variant="ghost"
                compact
                style={{ flex: 1 }}
                disabled={ro || pv.atual === pv.total}
                onPress={() => setField('pv.atual', pv.total)}
              />
              <Button title="Concluir" compact style={{ flex: 1 }} onPress={() => setEditaPv(false)} />
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Modal de Calculo Automatico ou Manual de Classe de Armadura */}
      <Modal visible={editaCa} transparent animationType="fade" onRequestClose={() => setEditaCa(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { maxHeight: '88%', backgroundColor: t.backgroundElement, borderColor: t.border }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <SectionTitle>Classe de Armadura</SectionTitle>
              <View style={[styles.statusChip, { borderColor: t.primary, backgroundColor: t.backgroundSelected }]}>
                <Txt mono bold style={{ fontSize: 18, color: t.primary }}>CA {caExibida}</Txt>
              </View>
            </View>

            <Label style={{ marginBottom: 2 }}>Fórmula ou Armadura Equipada</Label>
            <ScrollView style={{ maxHeight: 230 }} contentContainerStyle={{ gap: 6 }}>
              {PRESETS_ARMADURA.map((p) => {
                const selecionado =
                  cfgAtual.modo === p.modo &&
                  (p.modo !== 'leve' && p.modo !== 'media' && p.modo !== 'pesada'
                    ? true
                    : cfgAtual.baseArmadura === p.base);
                return (
                  <Pressable
                    key={p.id}
                    onPress={() => atualizarArmaduraConfig({ modo: p.modo, baseArmadura: p.base })}
                    style={[
                      styles.condChip,
                      {
                        borderColor: selecionado ? t.primary : t.border,
                        backgroundColor: selecionado ? t.primary : t.backgroundSelected,
                      },
                    ]}>
                    <Text style={{ color: selecionado ? t.onPrimary : t.text, fontWeight: '700', fontSize: 13 }}>
                      {p.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {cfgAtual.modo === 'manual' ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 }}>
                <Label style={{ marginBottom: 0 }}>Valor Fixo da CA</Label>
                <NumInput
                  value={ca}
                  min={0}
                  max={40}
                  big
                  onChange={(n) => setField('ca', n)}
                />
              </View>
            ) : (
              <View style={{ gap: 8, marginTop: 4 }}>
                {cfgAtual.modo !== 'monge' ? (
                  <Pressable
                    onPress={() => atualizarArmaduraConfig({ escudo: !cfgAtual.escudo })}
                    style={[
                      styles.condChip,
                      {
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        borderColor: cfgAtual.escudo ? t.primary : t.border,
                        backgroundColor: cfgAtual.escudo ? t.backgroundSelected : 'transparent',
                      },
                    ]}>
                    <Txt bold style={{ fontSize: 13.5 }}>Usando Escudo (+2 na CA)</Txt>
                    <Ionicons
                      name={cfgAtual.escudo ? 'checkbox' : 'square-outline'}
                      size={20}
                      color={cfgAtual.escudo ? t.primary : t.textSecondary}
                    />
                  </Pressable>
                ) : null}

                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Label style={{ marginBottom: 0 }}>Bônus Extra (Mágico / Estilo Defesa)</Label>
                  <NumInput
                    value={cfgAtual.bonusExtra}
                    min={-10}
                    max={15}
                    onChange={(n) => atualizarArmaduraConfig({ bonusExtra: n })}
                  />
                </View>
              </View>
            )}

            <Button title="Concluir" onPress={() => setEditaCa(false)} />
          </View>
        </View>
      </Modal>
      <StepperModal
        visible={editaIni}
        title="Bônus extra de Iniciativa"
        subtitle={`Destreza ${fmt(modificador(des))} + extra = ${fmt(ini)}`}
        value={extra}
        min={-20}
        max={20}
        onChange={(n) => setField('iniciativaExtra', n)}
        onClose={() => setEditaIni(false)}
      />

      {/* Modal de Concentração, Condições e Exaustão */}
      <Modal visible={modalStatus} transparent animationType="fade" onRequestClose={() => setModalStatus(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: t.backgroundElement, borderColor: t.border }]}>
            <SectionTitle>Concentração e Condições</SectionTitle>
            <Label>Magia em Concentração (avisa automaticamente se sofrer dano)</Label>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TextInput
                value={concentrando}
                editable={!ro}
                onChangeText={(v) => setField('concentrando', v)}
                placeholder="Ex.: Bless, Spirit Guardians, Hex..."
                placeholderTextColor={t.textSecondary}
                style={[styles.input, { borderColor: t.border, backgroundColor: t.input, color: t.text }]}
              />
              {concentrando && !ro ? (
                <Button title="Limpar" variant="ghost" onPress={() => setField('concentrando', '')} />
              ) : null}
            </View>

            <Label style={{ marginTop: 6 }}>Nível de Exaustão (0 a 6)</Label>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {[0, 1, 2, 3, 4, 5, 6].map((nv) => (
                <Pressable
                  key={nv}
                  disabled={ro}
                  onPress={() => setField('exaustao', nv)}
                  style={[
                    styles.exChip,
                    {
                      borderColor: nv > 0 ? t.danger : t.border,
                      backgroundColor: exaustao === nv ? (nv > 0 ? t.danger : t.primary) : 'transparent',
                    },
                  ]}>
                  <Txt bold style={{ color: exaustao === nv ? '#fff' : t.text }}>{nv}</Txt>
                </Pressable>
              ))}
            </View>

            <Label style={{ marginTop: 6 }}>Condições Ativas</Label>
            <ScrollView style={{ maxHeight: 200 }}>
              <View style={styles.condGrid}>
                {CONDICOES_5E.map((c) => {
                  const ativa = condicoes.includes(c);
                  return (
                    <Pressable
                      key={c}
                      disabled={ro}
                      onPress={() => toggleCondicao(c)}
                      style={[
                        styles.condChip,
                        {
                          borderColor: ativa ? t.danger : t.border,
                          backgroundColor: ativa ? t.danger : 'transparent',
                        },
                      ]}>
                      <Text style={{ color: ativa ? '#fff' : t.text, fontWeight: '700', fontSize: 13 }}>
                        {c}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>

            <Button title="Fechar" onPress={() => setModalStatus(false)} />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 8,
    borderWidth: 1,
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  desktopHeroRow: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  pvRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pvBtn: { borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  barra: { height: 6, borderRadius: 4, overflow: 'hidden', marginTop: 4 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', marginTop: 4 },
  stat: { alignItems: 'center', gap: 2, paddingVertical: 2, paddingHorizontal: 10, borderRadius: 12 },
  shield: { width: 68, height: 72, alignItems: 'center', justifyContent: 'center' },
  shieldCompact: { width: 52, height: 52, alignItems: 'center', justifyContent: 'center' },
  shieldTxt: { position: 'absolute', fontSize: 25, fontWeight: '900', top: 19 },
  ini: {
    height: 64,
    minWidth: 68,
    paddingHorizontal: 10,
    borderRadius: 32,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 2,
  },
  iniCompact: {
    height: 46,
    minWidth: 58,
    paddingHorizontal: 8,
    borderRadius: 23,
    borderWidth: 2,
  },
  statusRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6, marginTop: 6 },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1.5,
    borderRadius: 14,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 16 },
  modalCard: { width: '100%', maxWidth: 460, alignSelf: 'center', borderRadius: 18, borderWidth: 1, padding: 16, gap: 10 },
  input: { flex: 1, minWidth: 0, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, fontSize: 15 },
  exChip: { flex: 1, minWidth: 0, borderWidth: 1.5, borderRadius: 10, paddingVertical: 8, paddingHorizontal: 2, alignItems: 'center' },
  condGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  condChip: { borderWidth: 1.5, borderRadius: 14, paddingHorizontal: 11, paddingVertical: 6 },
});
