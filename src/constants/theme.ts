import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#0F172A',
    background: '#EDF1F7',
    backgroundElement: '#FFFFFF',
    backgroundSelected: '#E2E8F0',
    textSecondary: '#64748B',
    border: '#CBD5E1',
    primary: '#4F46E5',
    onPrimary: '#FFFFFF',
    success: '#059669',
    danger: '#E11D48',
    input: '#F8FAFC',
  },
  dark: {
    text: '#F8FAFC',
    background: '#090D16',
    backgroundElement: '#131A2A',
    backgroundSelected: '#1B2438',
    textSecondary: '#94A3B8',
    border: '#243049',
    primary: '#6366F1',
    onPrimary: '#FFFFFF',
    success: '#34D399',
    danger: '#FB7185',
    input: '#0E1422',
  },
} as const;

export type AccentPaletteKey = 'arcano' | 'carmesim' | 'esmeralda' | 'abissal' | 'ambar';

export const AccentPalettes: Record<
  AccentPaletteKey,
  { nome: string; light: string; dark: string; onPrimaryLight: string; onPrimaryDark: string }
> = {
  arcano: {
    nome: 'Aurora Índigo',
    light: '#4F46E5',
    dark: '#6366F1',
    onPrimaryLight: '#FFFFFF',
    onPrimaryDark: '#FFFFFF',
  },
  carmesim: {
    nome: 'Lua Carmesim',
    light: '#E11D48',
    dark: '#F43F5E',
    onPrimaryLight: '#FFFFFF',
    onPrimaryDark: '#FFFFFF',
  },
  esmeralda: {
    nome: 'Névoa Esmeralda',
    light: '#059669',
    dark: '#10B981',
    onPrimaryLight: '#FFFFFF',
    onPrimaryDark: '#04261C',
  },
  abissal: {
    nome: 'Abissal',
    light: '#0284C7',
    dark: '#38BDF8',
    onPrimaryLight: '#FFFFFF',
    onPrimaryDark: '#062030',
  },
  ambar: {
    nome: 'Prata Lunar',
    light: '#475569',
    dark: '#94A3B8',
    onPrimaryLight: '#FFFFFF',
    onPrimaryDark: '#090D16',
  },
};

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'Georgia',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const Radii = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 22,
  pill: 999,
} as const;

export const MaxContentWidth = 820;
export const MaxDesktopWidth = 1280;
export const DesktopBreakpoint = 960;
