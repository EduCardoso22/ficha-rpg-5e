import { Ionicons } from '@expo/vector-icons';
import { ReactNode, useState } from 'react';
import { Platform, Pressable, StyleProp, StyleSheet, Text, TextInput, TextStyle, View, ViewStyle } from 'react-native';

import { Fonts, Radii } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { setField, useFichaStore, useField } from '@/store/useFichaStore';
import { clamp } from '@/utils/calc';

export function useReadOnly() {
  return useFichaStore((s) => s.readOnly);
}

export function Card({
  children,
  style,
  accent,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  accent?: boolean;
}) {
  const t = useTheme();
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: t.backgroundElement,
          borderColor: accent ? t.primary : t.border,
        },
        style,
      ]}>
      {children}
    </View>
  );
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  const t = useTheme();
  return (
    <View style={styles.sectionRow}>
      <View style={styles.sectionTitleWrap}>
        <View style={[styles.sectionAccentPill, { backgroundColor: t.primary }]} />
        <Text style={[styles.section, { color: t.text }]}>{children}</Text>
      </View>
      {right ? <View style={styles.sectionRightWrap}>{right}</View> : null}
    </View>
  );
}

export function Label({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  const t = useTheme();
  return <Text style={[styles.label, { color: t.textSecondary }, style]}>{children}</Text>;
}

export function Txt({
  children,
  style,
  bold,
  serif,
  mono,
  numberOfLines,
}: {
  children: ReactNode;
  style?: StyleProp<TextStyle>;
  bold?: boolean;
  serif?: boolean;
  mono?: boolean;
  numberOfLines?: number;
}) {
  const t = useTheme();
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[
        { color: t.text, fontSize: 15 },
        serif && { fontFamily: Fonts.serif },
        mono && { fontFamily: Fonts.mono },
        bold && { fontWeight: '700' },
        style,
      ]}>
      {children}
    </Text>
  );
}

/** Campo de texto ligado a um caminho da ficha. */
export function FieldText({
  path,
  label,
  multiline,
  placeholder,
  style,
}: {
  path: string;
  label?: string;
  multiline?: boolean;
  placeholder?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useTheme();
  const value = useField<string>(path) ?? '';
  const readOnly = useReadOnly();
  return (
    <View style={style}>
      {label ? <Label>{label}</Label> : null}
      <TextInput
        value={value}
        onChangeText={(v) => setField(path, v)}
        editable={!readOnly}
        multiline={multiline}
        placeholder={placeholder}
        placeholderTextColor={t.textSecondary}
        style={[
          styles.input,
          { backgroundColor: t.input, borderColor: t.border, color: t.text },
          multiline && { minHeight: 90, textAlignVertical: 'top' },
        ]}
      />
    </View>
  );
}

/** Campo numérico: aceita edição livre e grava quando há um número válido. */
export function NumInput({
  value,
  onChange,
  min = -999,
  max = 9999,
  style,
  big,
  editable = true,
}: {
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
  style?: StyleProp<TextStyle>;
  big?: boolean;
  editable?: boolean;
}) {
  const t = useTheme();
  const [text, setText] = useState(String(value));
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      value={focused ? text : String(value)}
      keyboardType="numbers-and-punctuation"
      editable={editable}
      selectTextOnFocus
      onFocus={() => {
        setText(String(value));
        setFocused(true);
      }}
      onBlur={() => {
        setFocused(false);
      }}
      onChangeText={(s) => {
        setText(s);
        const n = parseInt(s, 10);
        if (!Number.isNaN(n)) onChange(clamp(n, min, max));
      }}
      style={[
        styles.num,
        { backgroundColor: t.input, borderColor: t.border, color: t.text, fontFamily: Fonts.mono },
        big && { fontSize: 20, fontWeight: '800', width: 68 },
        style,
      ]}
    />
  );
}

export function FieldNum({ path, label, min, max, style }: { path: string; label?: string; min?: number; max?: number; style?: StyleProp<ViewStyle> }) {
  const value = useField<number>(path) ?? 0;
  const readOnly = useReadOnly();
  return (
    <View style={[{ alignItems: 'center' }, style]}>
      <NumInput value={value} min={min} max={max} onChange={(n) => setField(path, n)} editable={!readOnly} big />
      {label ? <Label style={{ marginTop: 4 }}>{label}</Label> : null}
    </View>
  );
}

export function IconButton({
  name,
  onPress,
  disabled,
  color,
  size = 22,
}: {
  name: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  disabled?: boolean;
  color?: string;
  size?: number;
}) {
  const t = useTheme();
  return (
    <Pressable
      hitSlop={8}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.iconBtn, { opacity: disabled ? 0.35 : pressed ? 0.6 : 1 }]}>
      <Ionicons name={name} size={size} color={color ?? t.text} />
    </Pressable>
  );
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  disabled,
  icon,
  compact,
  style,
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'ghost' | 'danger';
  disabled?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useTheme();
  const bg = variant === 'primary' ? t.primary : variant === 'danger' ? t.danger : t.backgroundSelected;
  const border = variant === 'ghost' ? t.border : bg;
  const fg = variant === 'ghost' ? t.text : variant === 'danger' ? '#fff' : t.onPrimary;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.btn,
        compact && styles.btnCompact,
        { backgroundColor: bg, borderColor: border, opacity: disabled ? 0.5 : pressed ? 0.84 : 1 },
        style,
      ]}>
      {icon ? <Ionicons name={icon} size={compact ? 15 : 17} color={fg} /> : null}
      <Text
        numberOfLines={1}
        style={{ color: fg, fontWeight: '700', fontSize: compact ? 13 : 14, flexShrink: 1 }}>
        {title}
      </Text>
    </Pressable>
  );
}

/** Bolinha de proficiência (0/1/2). */
export function ProfDot({ level, onPress, disabled }: { level: number; onPress: () => void; disabled?: boolean }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} disabled={disabled} hitSlop={8}>
      <View
        style={[
          styles.dot,
          { borderColor: t.primary, backgroundColor: level > 0 ? t.primary : 'transparent' },
        ]}>
        {level === 2 ? <Ionicons name="star" size={11} color={t.onPrimary} /> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: Radii.lg,
    padding: 14,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOpacity: Platform.OS === 'web' ? 0.28 : 0.16,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  sectionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 10,
  },
  sectionTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
    minWidth: 150,
  },
  sectionRightWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
  },
  sectionAccentPill: { width: 4, height: 16, borderRadius: 2 },
  section: { fontFamily: Fonts.serif, fontSize: 16.5, fontWeight: '700', letterSpacing: 0.2, flexShrink: 1 },
  label: { fontSize: 11, fontWeight: '700', marginBottom: 4, textTransform: 'uppercase', letterSpacing: 0.5 },
  input: { borderWidth: 1, borderRadius: Radii.md, paddingHorizontal: 12, paddingVertical: 9, fontSize: 15, minWidth: 0 },
  num: { borderWidth: 1, borderRadius: Radii.md, paddingHorizontal: 6, paddingVertical: 6, fontSize: 15, textAlign: 'center', width: 60, maxWidth: '100%' },
  iconBtn: { padding: 5 },
  btn: { flexDirection: 'row', gap: 6, borderWidth: 1, borderRadius: Radii.md, paddingVertical: 10, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center', minWidth: 0 },
  btnCompact: { paddingVertical: 8, paddingHorizontal: 11 },
  dot: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
