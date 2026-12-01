import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Share, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Card, IconButton, Label, SectionTitle, Txt } from '@/components/ficha-ui';
import { MaxContentWidth } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { compartilharCom, definirFichaPublica, removerCompartilhamento } from '@/services/fichas';
import { useFichaStore } from '@/store/useFichaStore';
import { confirmarExclusaoFicha, useFichasListStore } from '@/store/useFichasListStore';

export function obterUrlPublicaFicha(fichaId: string): string {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}/ver/${fichaId}`;
  }
  const proj = process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || 'fichas-5e';
  return `https://${proj}.web.app/ver/${fichaId}`;
}

export default function CompartilharScreen() {
  const t = useTheme();
  const { fichaId } = useLocalSearchParams<{ fichaId: string }>();
  const ficha = useFichaStore((s) => s.ficha);
  const readOnly = useFichaStore((s) => s.readOnly);
  const remover = useFichasListStore((s) => s.remover);
  const [email, setEmail] = useState('');
  const [salvandoPublica, setSalvandoPublica] = useState(false);

  if (!ficha || readOnly) {
    return (
      <SafeAreaView style={{ flex: 1, padding: 16, backgroundColor: t.background }}>
        <Txt>Apenas o dono da ficha pode gerenciar o compartilhamento.</Txt>
      </SafeAreaView>
    );
  }

  const ehPublica = !!ficha.publica;
  const linkPublico = obterUrlPublicaFicha(fichaId);

  const avisar = (titulo: string, msg?: string) => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.alert(msg ? `${titulo}: ${msg}` : titulo);
    } else {
      Alert.alert(titulo, msg);
    }
  };

  const alternarPublica = async () => {
    if (salvandoPublica) return;
    const novoValor = !ehPublica;
    setSalvandoPublica(true);
    try {
      await definirFichaPublica(fichaId, novoValor);
      useFichaStore.setState((s) => (s.ficha ? { ficha: { ...s.ficha, publica: novoValor } } : s));
    } catch (e) {
      avisar('Erro ao atualizar link público', (e as Error).message);
    } finally {
      setSalvandoPublica(false);
    }
  };

  const copiarOuCompartilharLink = async () => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      try {
        if (navigator?.clipboard?.writeText) {
          await navigator.clipboard.writeText(linkPublico);
          window.alert('Link público copiado para a área de transferência!');
          return;
        }
      } catch {
        // Fallback para navegadores mobile / iOS PWA sem permissao de clipboard
      }
      window.prompt('Copie o link público da ficha:', linkPublico);
      return;
    }
    await Share.share({
      message: `Confira a ficha de ${ficha.titulo} no Fichas D&D: ${linkPublico}`,
    }).catch(() => {});
  };

  const adicionar = async () => {
    const limpo = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(limpo)) return avisar('E-mail inválido');
    try {
      await compartilharCom(fichaId, limpo);
      useFichaStore.setState((s) =>
        s.ficha && !s.ficha.sharedWithEmails.includes(limpo)
          ? { ficha: { ...s.ficha, sharedWithEmails: [...s.ficha.sharedWithEmails, limpo] } }
          : s,
      );
      setEmail('');
    } catch (e) {
      avisar('Erro', (e as Error).message);
    }
  };

  const removerEmail = async (alvo: string) => {
    try {
      await removerCompartilhamento(fichaId, alvo);
      useFichaStore.setState((s) =>
        s.ficha
          ? { ficha: { ...s.ficha, sharedWithEmails: s.ficha.sharedWithEmails.filter((x) => x !== alvo) } }
          : s,
      );
    } catch (e) {
      avisar('Erro', (e as Error).message);
    }
  };

  const excluir = () =>
    confirmarExclusaoFicha(async () => {
      try {
        await remover(fichaId);
        router.dismissAll();
      } catch (e) {
        avisar('Erro', (e as Error).message);
      }
    });

  return (
    <SafeAreaView edges={['bottom', 'left', 'right']} style={{ flex: 1, backgroundColor: t.background }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: 12, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', gap: 4 }}>
          <Card accent>
            <SectionTitle>Link Público de Visualização</SectionTitle>
            <Txt style={{ color: t.textSecondary, fontSize: 13, marginBottom: 10 }}>
              Qualquer pessoa com o link pode visualizar esta ficha em tempo real no navegador (sem precisar de login e sem expor seu diário pessoal).
            </Txt>

            <Pressable
              disabled={salvandoPublica}
              onPress={() => void alternarPublica()}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: 12,
                borderRadius: 12,
                borderWidth: 1.5,
                borderColor: ehPublica ? t.success : t.border,
                backgroundColor: ehPublica ? t.backgroundSelected : t.input,
                marginBottom: 10,
              }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                <Ionicons
                  name={ehPublica ? 'globe-outline' : 'lock-closed-outline'}
                  size={20}
                  color={ehPublica ? t.success : t.textSecondary}
                />
                <View style={{ flex: 1 }}>
                  <Txt bold style={{ fontSize: 14.5 }}>
                    {ehPublica ? 'Link Público Ativo' : 'Link Público Desativado'}
                  </Txt>
                  <Text style={{ fontSize: 11.5, color: t.textSecondary }}>
                    {ehPublica ? 'Toque para tornar privada novamente' : 'Toque para gerar acesso público de leitura'}
                  </Text>
                </View>
              </View>
              <Ionicons
                name={ehPublica ? 'checkmark-circle' : 'ellipse-outline'}
                size={22}
                color={ehPublica ? t.success : t.textSecondary}
              />
            </Pressable>

            {ehPublica ? (
              <View style={{ gap: 8 }}>
                <View
                  style={{
                    borderWidth: 1,
                    borderColor: t.border,
                    backgroundColor: t.input,
                    borderRadius: 10,
                    paddingHorizontal: 12,
                    paddingVertical: 9,
                  }}>
                  <Text selectable style={{ color: t.primary, fontSize: 12.5, fontWeight: '700' }}>
                    {linkPublico}
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <Button
                    title={Platform.OS === 'web' ? 'Copiar Link' : 'Compartilhar'}
                    icon="share-social-outline"
                    compact
                    style={{ flex: 1 }}
                    onPress={() => void copiarOuCompartilharLink()}
                  />
                  <Button
                    title="Abrir Página"
                    icon="open-outline"
                    variant="ghost"
                    compact
                    style={{ flex: 1 }}
                    onPress={() => router.push({ pathname: '/ver/[id]', params: { id: fichaId } })}
                  />
                </View>
              </View>
            ) : null}
          </Card>

          <Card>
            <SectionTitle>Compartilhar com o Mestre (E-mail)</SectionTitle>
            <Label>E-mail do Mestre (aparecerá em Compartilhadas Comigo e no Escudo)</Label>
            <TextInput
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              placeholder="mestre@email.com"
              placeholderTextColor={t.textSecondary}
              style={{
                borderWidth: 1,
                borderColor: t.border,
                backgroundColor: t.input,
                color: t.text,
                borderRadius: 10,
                padding: 10,
                marginBottom: 8,
              }}
            />
            <Button title="Conceder Acesso" onPress={() => void adicionar()} disabled={!email.trim()} />
          </Card>

          <Card>
            <SectionTitle>E-mails com Acesso</SectionTitle>
            {ficha.sharedWithEmails.length === 0 ? <Label>Ninguém ainda.</Label> : null}
            {ficha.sharedWithEmails.map((e) => (
              <View key={e} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Txt style={{ flex: 1 }}>{e}</Txt>
                <IconButton name="close-circle" color={t.danger} onPress={() => void removerEmail(e)} />
              </View>
            ))}
          </Card>

          <Button title="Excluir ficha" variant="danger" onPress={excluir} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
