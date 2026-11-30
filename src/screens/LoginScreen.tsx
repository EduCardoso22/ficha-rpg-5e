import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Txt } from '@/components/ficha-ui';
import { DesktopBreakpoint, Fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { resetPassword, signIn, signInAsGuest, signUp, traduzErroAuth } from '@/services/auth';

const DESTAQUES = [
  {
    icone: 'document-text-outline' as const,
    titulo: 'Oficial + Homebrew',
    texto: 'Raças, classes, subclasses e magias do 5etools ou customizadas.',
  },
  {
    icone: 'dice-d20' as const,
    titulo: 'Rolagens com Contexto',
    texto: 'Dados integrados com vantagem, desvantagem e alertas de condição.',
  },
  {
    icone: 'people-outline' as const,
    titulo: 'Mesa ao Vivo e Escudo',
    texto: 'Iniciativa em tempo real, feed de rolagens e fichas compartilhadas.',
  },
];

export default function LoginScreen() {
  const t = useTheme();
  const { width } = useWindowDimensions();
  const isDesktop = width >= DesktopBreakpoint;
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [cadastro, setCadastro] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const enviar = async () => {
    setBusy(true);
    setMsg(null);
    try {
      await (cadastro ? signUp(email, senha) : signIn(email, senha));
    } catch (e) {
      const code = (e as { code?: string })?.code ?? '';
      const textoErro =
        code === 'auth/user-not-found' || code === 'auth/invalid-credential'
          ? 'E-mail não cadastrado na plataforma.'
          : traduzErroAuth(e);
      setMsg(textoErro);
      if (Platform.OS !== 'web') {
        Alert.alert('Erro de Autenticação', textoErro);
      }
    } finally {
      setBusy(false);
    }
  };

  const entrarConvidado = async () => {
    setBusy(true);
    setMsg(null);
    try {
      await signInAsGuest();
    } catch (e) {
      setMsg(traduzErroAuth(e));
    } finally {
      setBusy(false);
    }
  };

  const esqueci = async () => {
    if (!email) return setMsg('Digite seu e-mail primeiro.');
    try {
      await resetPassword(email);
      setMsg('E-mail de redefinição enviado.');
    } catch (e) {
      setMsg(traduzErroAuth(e));
    }
  };

  const input = [styles.input, { backgroundColor: t.input, borderColor: t.border, color: t.text }];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: t.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.scrollContent}>
          <View style={[styles.shell, isDesktop ? styles.shellDesktop : null]}>
            {isDesktop ? (
              <View style={styles.heroCol}>
                <View style={[styles.badgePill, { borderColor: t.primary, backgroundColor: t.backgroundElement }]}>
                  <MaterialCommunityIcons name="dice-d20" size={16} color={t.primary} />
                  <Text style={{ color: t.primary, fontWeight: '800', fontSize: 12 }}>
                    Fichas D&D · Web e Android
                  </Text>
                </View>

                <Text style={[styles.heroTitle, { color: t.text, fontFamily: Fonts.serif }]}>
                  Suas fichas e sua mesa em sintonia.
                </Text>
                <Txt style={[styles.heroSub, { color: t.textSecondary }]}>
                  Crie personagens em minutos, role direto da ficha e acompanhe o combate em tempo real com seus amigos.
                </Txt>

                <View style={styles.featureList}>
                  {DESTAQUES.map((d) => (
                    <View
                      key={d.titulo}
                      style={[
                        styles.featureCard,
                        { backgroundColor: t.backgroundElement, borderColor: t.border },
                      ]}>
                      <View style={[styles.featureIcon, { backgroundColor: t.backgroundSelected }]}>
                        {d.icone === 'dice-d20' ? (
                          <MaterialCommunityIcons name="dice-d20" size={20} color={t.primary} />
                        ) : (
                          <Ionicons name={d.icone} size={20} color={t.primary} />
                        )}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Txt bold style={{ fontSize: 15 }}>{d.titulo}</Txt>
                        <Txt style={{ fontSize: 13, color: t.textSecondary }}>{d.texto}</Txt>
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}

            <View
              style={[
                styles.container,
                styles.editorialCard,
                {
                  backgroundColor: t.backgroundElement,
                  borderColor: t.border,
                },
              ]}>
              <Image
                source={require('../../assets/images/d20-logo.png')}
                style={[styles.logo, { tintColor: t.primary }]}
                resizeMode="contain"
              />
              <Text style={[styles.title, { color: t.text, fontFamily: Fonts.serif }]}>Fichas D&D</Text>
              <Txt style={{ textAlign: 'center', marginBottom: isDesktop ? 14 : 8, color: t.textSecondary }}>
                {cadastro ? 'Crie sua conta para salvar na nuvem' : 'Acesse sua conta ou entre como convidado'}
              </Txt>
              {!isDesktop ? (
                <View style={styles.mobileHighlights}>
                  <View style={[styles.mobileChip, { borderColor: t.border, backgroundColor: t.background }]}>
                    <Ionicons name="document-text-outline" size={13} color={t.primary} />
                    <Text style={{ color: t.textSecondary, fontSize: 11, fontWeight: '700' }}>5etools + Homebrew</Text>
                  </View>
                  <View style={[styles.mobileChip, { borderColor: t.border, backgroundColor: t.background }]}>
                    <MaterialCommunityIcons name="dice-d20" size={13} color={t.primary} />
                    <Text style={{ color: t.textSecondary, fontSize: 11, fontWeight: '700' }}>Dados e Condições</Text>
                  </View>
                  <View style={[styles.mobileChip, { borderColor: t.border, backgroundColor: t.background }]}>
                    <Ionicons name="people-outline" size={13} color={t.primary} />
                    <Text style={{ color: t.textSecondary, fontSize: 11, fontWeight: '700' }}>Mesa ao Vivo</Text>
                  </View>
                </View>
              ) : null}
              <TextInput
                style={input}
                value={email}
                onChangeText={(v) => {
                  setEmail(v);
                  if (msg) setMsg(null);
                }}
                placeholder="E-mail"
                placeholderTextColor={t.textSecondary}
                autoCapitalize="none"
                keyboardType="email-address"
                autoComplete="email"
              />
              <TextInput
                style={input}
                value={senha}
                onChangeText={(v) => {
                  setSenha(v);
                  if (msg) setMsg(null);
                }}
                placeholder="Senha"
                placeholderTextColor={t.textSecondary}
                secureTextEntry
                autoCapitalize="none"
                onSubmitEditing={enviar}
              />
              {msg ? (
                <View style={[styles.errorBox, { borderColor: t.danger }]}>
                  <Ionicons name="alert-circle" size={18} color={t.danger} />
                  <Text style={[styles.errorText, { color: t.danger }]}>{msg}</Text>
                </View>
              ) : null}
              {busy ? (
                <ActivityIndicator color={t.primary} />
              ) : (
                <Button
                  title={cadastro ? 'Cadastrar' : 'Entrar'}
                  onPress={enviar}
                  disabled={!email || senha.length < 6}
                />
              )}
              <Button
                title={cadastro ? 'Já tenho conta' : 'Criar conta'}
                variant="ghost"
                onPress={() => {
                  setCadastro((v) => !v);
                  setMsg(null);
                }}
              />
              {!cadastro ? <Button title="Esqueci a senha" variant="ghost" onPress={esqueci} /> : null}
              <View style={[styles.divider, { backgroundColor: t.border }]} />
              <Button
                title="Entrar como Convidado"
                variant="ghost"
                onPress={entrarConvidado}
                disabled={busy}
              />
              <View style={styles.credits}>
                <Text style={[styles.creditsTxt, { color: t.textSecondary }]}>
                  Por Eduardo Cardoso Oliveira
                </Text>
                <View style={styles.linksRow}>
                  <Pressable
                    onPress={() => Linking.openURL('https://github.com/EduCardoso22/ficha-rpg-5e')}
                    style={styles.instaRow}>
                    <Ionicons name="logo-github" size={14} color={t.primary} />
                    <Text style={[styles.creditsLink, { color: t.primary }]}>GitHub</Text>
                  </Pressable>
                  <Text style={{ color: t.textSecondary, fontSize: 12 }}>·</Text>
                  <Pressable
                    onPress={() => Linking.openURL('https://instagram.com/Edu0_22_')}
                    style={styles.instaRow}>
                    <Ionicons name="logo-instagram" size={14} color={t.primary} />
                    <Text style={[styles.creditsLink, { color: t.primary }]}>@Edu0_22_</Text>
                  </Pressable>
                </View>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  scrollContent: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  shell: { width: '100%', maxWidth: 1020, alignSelf: 'center', alignItems: 'center' },
  shellDesktop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 40 },
  heroCol: { flex: 1, gap: 14, paddingRight: 8 },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  heroTitle: { fontSize: 38, fontWeight: '900', lineHeight: 44 },
  heroSub: { fontSize: 16, lineHeight: 24 },
  featureList: { gap: 10, marginTop: 6 },
  featureCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
  },
  featureIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  container: { width: '100%', maxWidth: 420, alignSelf: 'center', gap: 12 },
  editorialCard: {
    borderWidth: 1,
    borderRadius: 22,
    padding: 26,
    shadowColor: '#000',
    shadowOpacity: 0.32,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  logo: { width: 80, height: 80, alignSelf: 'center', marginBottom: 2 },
  title: { fontSize: 30, fontWeight: '900', textAlign: 'center' },
  mobileHighlights: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
    marginBottom: 8,
  },
  mobileChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16 },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  errorText: { fontSize: 14, fontWeight: '700', textAlign: 'center', flexShrink: 1 },
  divider: { height: 1, marginVertical: 4 },
  credits: { marginTop: 12, alignItems: 'center', gap: 4 },
  creditsTxt: { fontSize: 12, textAlign: 'center' },
  linksRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  instaRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  creditsLink: { fontSize: 12, fontWeight: '700' },
});
