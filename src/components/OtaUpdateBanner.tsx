import { Ionicons } from '@expo/vector-icons';
import * as Updates from 'expo-updates';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, AppState, Modal, Platform, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ficha-ui';
import { useTheme } from '@/hooks/use-theme';

type FaseOta = 'ocioso' | 'verificando' | 'sem_att' | 'disponivel' | 'baixando' | 'reiniciando' | 'erro';

let abrirFluxoManualRef: (() => void) | null = null;

/** Verifica manualmente se há atualização OTA abrindo o modal com barra de progresso. */
export async function verificarAtualizacaoManual() {
  if (Platform.OS === 'web' || __DEV__) {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.alert('Na versão Web as atualizações são aplicadas automaticamente ao recarregar a página.');
    } else {
      Alert.alert('Modo Desenvolvimento', 'No APK instalado o aplicativo verifica atualizações via EAS Update.');
    }
    return;
  }

  if (abrirFluxoManualRef) {
    abrirFluxoManualRef();
    return;
  }

  try {
    const update = await Updates.checkForUpdateAsync();
    if (!update.isAvailable) {
      Alert.alert('Tudo Atualizado', 'Você já está usando a versão mais recente do Fichas D&D.');
    }
  } catch (e) {
    Alert.alert('Erro ao verificar atualização', (e as Error).message);
  }
}

export function OtaUpdateBanner() {
  if (Platform.OS === 'web' || __DEV__) return null;
  return <OtaUpdateBannerNative />;
}

function OtaUpdateBannerNative() {
  const t = useTheme();
  const { downloadProgress, isUpdatePending } = Updates.useUpdates();

  const [visivel, setVisivel] = useState(false);
  const [fase, setFase] = useState<FaseOta>('ocioso');
  const [progressoVisual, setProgressoVisual] = useState(0);
  const [mensagemErro, setMensagemErro] = useState<string | null>(null);
  const emAndamentoRef = useRef(false);

  const reiniciarComSeguranca = useCallback(async () => {
    setFase('reiniciando');
    setProgressoVisual(100);
    // Aguarda um instante em 100% para o usuário visualizar a conclusão
    await new Promise((r) => setTimeout(r, 450));
    // Fecha o Modal nativo ANTES do reloadAsync para evitar que o Android encerre a Activity
    setVisivel(false);
    await new Promise((r) => setTimeout(r, 220));
    try {
      await Updates.reloadAsync({
        reloadScreenOptions: {
          backgroundColor: t.background,
          fade: true,
          spinner: {
            enabled: true,
            color: t.primary,
          },
        },
      });
    } catch {
      await Updates.reloadAsync();
    }
  }, [t.background, t.primary]);

  const baixarEReiniciar = useCallback(
    async (jaBaixada: boolean) => {
      if (emAndamentoRef.current) return;
      emAndamentoRef.current = true;
      setMensagemErro(null);
      setFase('baixando');
      setProgressoVisual(jaBaixada ? 35 : 8);

      // Rampa suave caso o servidor CDN não envie Content-Length contínuo
      const intervalo = setInterval(() => {
        setProgressoVisual((atual) => (atual < 88 ? atual + 6 : atual));
      }, 180);

      try {
        if (!jaBaixada) {
          await Updates.fetchUpdateAsync();
        } else {
          await new Promise((r) => setTimeout(r, 450));
        }
        clearInterval(intervalo);
        await reiniciarComSeguranca();
      } catch (e) {
        clearInterval(intervalo);
        setFase('erro');
        setMensagemErro((e as Error).message || 'Não foi possível baixar a atualização.');
      } finally {
        emAndamentoRef.current = false;
      }
    },
    [reiniciarComSeguranca],
  );

  const checarSilencioso = useCallback(async () => {
    if (emAndamentoRef.current) return;
    try {
      const update = await Updates.checkForUpdateAsync();
      if (update.isAvailable || isUpdatePending) {
        setFase('disponivel');
        setVisivel(true);
      }
    } catch {
      // Falha silenciosa sem internet na abertura automática
    }
  }, [isUpdatePending]);

  const iniciarChecagemManual = useCallback(async () => {
    if (emAndamentoRef.current) return;
    setMensagemErro(null);
    setProgressoVisual(0);
    setFase('verificando');
    setVisivel(true);
    try {
      if (isUpdatePending) {
        await baixarEReiniciar(true);
        return;
      }
      const update = await Updates.checkForUpdateAsync();
      if (update.isAvailable) {
        await baixarEReiniciar(false);
      } else {
        setFase('sem_att');
      }
    } catch (e) {
      setFase('erro');
      setMensagemErro((e as Error).message || 'Sem conexão para verificar atualizações.');
    }
  }, [baixarEReiniciar, isUpdatePending]);

  useEffect(() => {
    abrirFluxoManualRef = () => {
      void iniciarChecagemManual();
    };
    return () => {
      abrirFluxoManualRef = null;
    };
  }, [iniciarChecagemManual]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void checarSilencioso();
    }, 300);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void checarSilencioso();
    });
    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, [checarSilencioso]);

  if (!visivel) return null;

  const pctNativo =
    typeof downloadProgress === 'number' && downloadProgress > 0
      ? Math.min(99, Math.round(downloadProgress * 100))
      : 0;
  const progressoExibido =
    fase === 'reiniciando' ? 100 : Math.min(99, Math.max(progressoVisual, pctNativo));

  const bloqueado = fase === 'baixando' || fase === 'reiniciando' || fase === 'verificando';

  return (
    <Modal
      visible={visivel}
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!bloqueado) setVisivel(false);
      }}>
      <View style={styles.overlay}>
        <View
          style={[
            styles.card,
            {
              backgroundColor: t.backgroundElement,
              borderColor: t.border,
              borderTopColor: t.primary,
            },
          ]}>
          <View style={[styles.iconCircle, { backgroundColor: t.backgroundSelected, borderColor: t.primary }]}>
            <Ionicons
              name={
                fase === 'sem_att'
                  ? 'checkmark-circle-outline'
                  : fase === 'erro'
                    ? 'alert-circle-outline'
                    : 'cloud-download-outline'
              }
              size={28}
              color={fase === 'erro' ? t.danger : t.primary}
            />
          </View>

          {fase === 'verificando' ? (
            <>
              <Text style={[styles.title, { color: t.text }]}>Procurando atualizações...</Text>
              <Text style={[styles.desc, { color: t.textSecondary }]}>
                Conferindo se há uma nova versão disponível no servidor.
              </Text>
            </>
          ) : null}

          {fase === 'sem_att' ? (
            <>
              <Text style={[styles.title, { color: t.text }]}>Tudo atualizado</Text>
              <Text style={[styles.desc, { color: t.textSecondary }]}>
                Você já está usando a versão mais recente do Fichas D&D.
              </Text>
              <View style={styles.actions}>
                <View style={{ flex: 1 }}>
                  <Button title="Fechar" onPress={() => setVisivel(false)} />
                </View>
              </View>
            </>
          ) : null}

          {fase === 'disponivel' ? (
            <>
              <Text style={[styles.title, { color: t.text }]}>Nova versão disponível!</Text>
              <Text style={[styles.desc, { color: t.textSecondary }]}>
                Toque em Atualizar Agora para baixar as novidades e reiniciar o aplicativo automaticamente.
              </Text>
              <View style={styles.actions}>
                <View style={{ flex: 1 }}>
                  <Button title="Depois" variant="ghost" onPress={() => setVisivel(false)} />
                </View>
                <View style={{ flex: 1 }}>
                  <Button
                    title="Atualizar Agora"
                    icon="cloud-download-outline"
                    onPress={() => void baixarEReiniciar(isUpdatePending)}
                  />
                </View>
              </View>
            </>
          ) : null}

          {fase === 'baixando' || fase === 'reiniciando' ? (
            <>
              <Text style={[styles.title, { color: t.text }]}>
                {fase === 'reiniciando' ? 'Reiniciando aplicativo...' : 'Baixando atualização...'}
              </Text>
              <Text style={[styles.desc, { color: t.textSecondary }]}>
                {fase === 'reiniciando'
                  ? 'Aplicando a nova versão, aguarde um instante.'
                  : 'Não feche o aplicativo enquanto o pacote é preparado.'}
              </Text>

              <View style={styles.progressWrap}>
                <View style={[styles.progressTrack, { backgroundColor: t.backgroundSelected }]}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        width: `${Math.min(100, Math.max(5, progressoExibido))}%`,
                        backgroundColor: t.primary,
                      },
                    ]}
                  />
                </View>
                <Text style={[styles.progressText, { color: t.primary }]}>
                  {progressoExibido}%
                </Text>
              </View>
            </>
          ) : null}

          {fase === 'erro' ? (
            <>
              <Text style={[styles.title, { color: t.danger }]}>Falha ao atualizar</Text>
              <Text style={[styles.desc, { color: t.textSecondary }]}>
                {mensagemErro ?? 'Verifique sua conexão e tente novamente.'}
              </Text>
              <View style={styles.actions}>
                <View style={{ flex: 1 }}>
                  <Button title="Fechar" variant="ghost" onPress={() => setVisivel(false)} />
                </View>
                <View style={{ flex: 1 }}>
                  <Button
                    title="Tentar de novo"
                    onPress={() => void baixarEReiniciar(false)}
                  />
                </View>
              </View>
            </>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    alignSelf: 'center',
    borderRadius: 18,
    borderWidth: 1,
    borderTopWidth: 4,
    padding: 20,
    alignItems: 'center',
    gap: 10,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 19, fontWeight: '800', textAlign: 'center' },
  desc: { fontSize: 14, textAlign: 'center', lineHeight: 20 },
  progressWrap: { width: '100%', gap: 6, marginTop: 4 },
  progressTrack: {
    width: '100%',
    height: 10,
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  progressText: {
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'right',
  },
  actions: { flexDirection: 'row', gap: 10, width: '100%', marginTop: 6 },
});
