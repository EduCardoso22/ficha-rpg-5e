import { Ionicons } from '@expo/vector-icons';
import { memo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { StepperModal } from '@/components/StepperModal';
import { useReadOnly } from '@/components/ficha-ui';
import { Fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useDiceStore } from '@/store/useDiceStore';
import { setField } from '@/store/useFichaStore';
import { ATRIBUTO_NOMES, AtributoKey } from '@/types/ficha';
import { fmt, modificador } from '@/utils/calc';

interface Props {
  atributo: AtributoKey;
  valor: number;
  horizontal?: boolean;
}

/**
 * Toque no modificador para rolar teste de atributo (1d20 + mod);
 * toque no valor base (ou segure) para editar o atributo.
 */
export const AtributoCard = memo(function AtributoCard({ atributo, valor, horizontal }: Props) {
  const t = useTheme();
  const ro = useReadOnly();
  const [editando, setEditando] = useState(false);
  const mod = modificador(valor);
  const rolarD20 = useDiceStore((s) => s.rolarD20);

  return (
    <>
      <View
        style={[
          styles.card,
          horizontal && styles.cardHorizontal,
          {
            backgroundColor: t.backgroundElement,
            borderColor: mod >= 3 ? t.primary : t.border,
          },
        ]}>
        <Pressable
          onPress={() => rolarD20(`Teste de ${ATRIBUTO_NOMES[atributo]}`, mod)}
          onLongPress={() => rolarD20(`Teste de ${ATRIBUTO_NOMES[atributo]}`, mod, 'vantagem')}
          style={({ pressed }) => [
            styles.rollArea,
            pressed && { backgroundColor: t.backgroundSelected },
          ]}>
          <Text style={[styles.nome, { color: mod >= 3 ? t.primary : t.textSecondary }]} numberOfLines={1}>
            {ATRIBUTO_NOMES[atributo]}
          </Text>
          <Text style={[styles.mod, { fontFamily: Fonts.serif, color: mod < 0 ? t.danger : mod >= 3 ? t.primary : t.text }]}>
            {fmt(mod)}
          </Text>
        </Pressable>

        <Pressable
          disabled={ro}
          onPress={() => setEditando(true)}
          hitSlop={6}
          style={({ pressed }) => [
            styles.base,
            {
              borderColor: pressed ? t.primary : t.border,
              backgroundColor: pressed ? t.backgroundSelected : t.backgroundSelected,
            },
          ]}>
          <Text style={[styles.baseTxt, { fontFamily: Fonts.mono, color: t.text }]}>{valor}</Text>
          {!ro ? <Ionicons name="pencil" size={10} color={t.textSecondary} /> : null}
        </Pressable>
      </View>

      <StepperModal
        visible={editando}
        title={ATRIBUTO_NOMES[atributo]}
        subtitle={`Modificador ${fmt(mod)}`}
        value={valor}
        min={1}
        max={30}
        onChange={(n) => setField(`atributos.${atributo}`, n)}
        onClose={() => setEditando(false)}
      />
    </>
  );
});

const styles = StyleSheet.create({
  card: {
    width: '31%',
    minWidth: 92,
    flexGrow: 1,
    borderWidth: 1.5,
    borderRadius: 15,
    paddingBottom: 7,
    paddingHorizontal: 4,
    alignItems: 'center',
    overflow: 'hidden',
  },
  cardHorizontal: {
    width: 'auto',
    flex: 1,
    minWidth: 100,
  },
  rollArea: {
    width: '100%',
    paddingTop: 7,
    paddingBottom: 3,
    alignItems: 'center',
  },
  nome: { fontSize: 10, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.2 },
  mod: { fontSize: 28, fontWeight: '900', lineHeight: 34 },
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minWidth: 42,
    paddingHorizontal: 9,
    paddingVertical: 2,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
  },
  baseTxt: { fontSize: 12.5, fontWeight: '700' },
});
