import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Card, IconButton, Label, SectionTitle, Txt } from '@/components/ficha-ui';
import { TutorialTarget } from '@/components/TutorialTarget';
import { DesktopBreakpoint, Fonts, MaxContentWidth, MaxDesktopWidth } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  AcervoPersonagem,
  listarAcervo,
  publicarNoAcervo,
  removerDoAcervo,
} from '@/services/acervo';
import { LOCAL_GUEST_UID, useAuthStore } from '@/store/useAuthStore';
import { useDiceStore } from '@/store/useDiceStore';
import {
  confirmarExclusaoFicha,
  serializarFichaJson,
  useFichasListStore,
} from '@/store/useFichasListStore';
import { Ficha } from '@/types/ficha';
import { fmt, iniciativa, percepcaoPassiva } from '@/utils/calc';
import { TEMPLATES_ONESHOT, TemplateOneShot } from '@/utils/templatesOneShot';

function FichaCard({
  ficha,
  compartilhada,
  podePublicar,
  isDesktop,
  onPublicar,
  onDuplicar,
  onExportar,
  onExcluir,
}: {
  ficha: Ficha;
  compartilhada: boolean;
  podePublicar: boolean;
  isDesktop: boolean;
  onPublicar: () => void;
  onDuplicar: () => void;
  onExportar: () => void;
  onExcluir: () => void;
}) {
  const t = useTheme();
  const razao = ficha.pv.total > 0 ? ficha.pv.atual / ficha.pv.total : 0;
  const corPv = razao <= 0.25 ? t.danger : razao <= 0.5 ? '#38BDF8' : t.success;

  return (
    <Pressable
      onPress={() => router.push({ pathname: '/ficha/[id]', params: { id: ficha.id } })}
      onLongPress={() => {
        if (!compartilhada) onExcluir();
      }}
      style={isDesktop ? styles.gridCardWrap : styles.fullCardWrap}>
      <Card style={styles.card}>
        <View style={styles.cardTopRow}>
          <View
            style={[
              styles.initialsBadge,
              {
                backgroundColor: t.backgroundSelected,
                borderColor: compartilhada ? t.border : t.primary,
              },
            ]}>
            {ficha.lore?.avatar ? (
              <Image source={{ uri: ficha.lore.avatar }} style={StyleSheet.absoluteFill} contentFit="cover" />
            ) : (
              <Text style={{ color: t.text, fontFamily: Fonts.serif, fontWeight: '700', fontSize: 16 }}>
                {(ficha.titulo || 'SN').slice(0, 2).toUpperCase()}
              </Text>
            )}
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Txt serif bold numberOfLines={1} style={{ fontSize: 18 }}>
              {ficha.titulo || 'Sem nome'}
            </Txt>
            <Text numberOfLines={1} style={{ color: t.textSecondary, fontSize: 12.5 }}>
              {[ficha.raca, ficha.classe, ficha.subclasse ? `(${ficha.subclasse})` : ''].filter(Boolean).join(' · ') || 'Sem classe definida'}
              {compartilhada ? ` · ${ficha.ownerEmail}` : ''}
            </Text>
          </View>
          <View style={[styles.lvlPill, { backgroundColor: t.backgroundSelected, borderColor: t.border }]}>
            <Text style={{ color: t.text, fontSize: 11.5, fontWeight: '800' }}>Nv {ficha.nivel}</Text>
          </View>
        </View>

        <View style={styles.tacticalGrid}>
          <View style={[styles.tacticalBox, { backgroundColor: t.backgroundSelected }]}>
            <Text style={{ color: t.textSecondary, fontSize: 11 }}>CA</Text>
            <Txt mono bold style={{ fontSize: 15 }}>{ficha.ca}</Txt>
          </View>
          <View style={[styles.tacticalBox, { backgroundColor: t.backgroundSelected }]}>
            <Text style={{ color: t.textSecondary, fontSize: 11 }}>Inic.</Text>
            <Txt mono bold style={{ fontSize: 15 }}>{fmt(iniciativa(ficha))}</Txt>
          </View>
          <View style={[styles.tacticalBox, { backgroundColor: t.backgroundSelected }]}>
            <Text style={{ color: t.textSecondary, fontSize: 11 }}>Percep.</Text>
            <Txt mono bold style={{ fontSize: 15 }}>{percepcaoPassiva(ficha)}</Txt>
          </View>
        </View>

        <View style={{ gap: 5 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ color: t.textSecondary, fontSize: 12 }}>Pontos de Vida</Text>
            <Text style={{ color: corPv, fontFamily: Fonts.mono, fontWeight: '800', fontSize: 13 }}>
              {ficha.pv.atual} / {ficha.pv.total}
            </Text>
          </View>
          <View style={[styles.hpMiniTrack, { backgroundColor: t.backgroundSelected }]}>
            <View
              style={{
                width: `${Math.min(100, razao * 100)}%`,
                height: '100%',
                backgroundColor: corPv,
              }}
            />
          </View>
        </View>

        <View style={[styles.cardFooter, { borderTopColor: t.border }]}>
          <Text style={{ fontSize: 12, color: t.textSecondary }}>
            {compartilhada ? 'Modo leitura' : 'Abrir grimório'}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
            {podePublicar ? (
              <IconButton name="cloud-upload-outline" size={17} color={t.primary} onPress={onPublicar} />
            ) : null}
            <IconButton name="copy-outline" size={17} color={t.textSecondary} onPress={onDuplicar} />
            <IconButton name="code-slash-outline" size={17} color={t.textSecondary} onPress={onExportar} />
            {!compartilhada ? (
              <IconButton name="trash-outline" size={17} color={t.danger} onPress={onExcluir} />
            ) : null}
          </View>
        </View>
      </Card>
    </Pressable>
  );
}

export default function FichasScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const isDesktop = width >= DesktopBreakpoint;
  const user = useAuthStore((s) => s.user)!;
  const ehConvidadoLocal = user.uid === LOCAL_GUEST_UID;
  const { minhas, compartilhadas, loading, error, start, stop, remover, duplicar, importarJson } =
    useFichasListStore();
  const codigoMesa = useDiceStore((s) => s.codigoMesa);

  const [modalMode, setModalMode] = useState<'import' | 'export' | null>(null);
  const [jsonText, setJsonText] = useState('');
  const [exportTitle, setExportTitle] = useState('');

  // Modal de Personagens Prontos (One-Shot) e Acervo da Comunidade
  const [acervoAberto, setAcervoAberto] = useState(false);
  const [abaAcervo, setAbaAcervo] = useState<'oneshot' | 'comunidade'>('oneshot');
  const [buscaAcervo, setBuscaAcervo] = useState('');
  const [listaComunidade, setListaComunidade] = useState<AcervoPersonagem[]>([]);
  const [carregandoAcervo, setCarregandoAcervo] = useState(false);
  const [erroAcervo, setErroAcervo] = useState<string | null>(null);
  const [clonandoId, setClonandoId] = useState<string | null>(null);

  // Modal de Publicacao no Acervo
  const [fichaParaPublicar, setFichaParaPublicar] = useState<Ficha | null>(null);
  const [autorInput, setAutorInput] = useState('');
  const [descricaoInput, setDescricaoInput] = useState('');
  const [publicando, setPublicando] = useState(false);

  useEffect(() => {
    start(user.uid, user.email ?? '');
    return stop;
  }, [user.uid, user.email, start, stop]);

  const avisar = (titulo: string, msg: string) => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.alert(`${titulo}: ${msg}`);
    } else {
      Alert.alert(titulo, msg);
    }
  };

  const carregarComunidade = async () => {
    if (ehConvidadoLocal) {
      setErroAcervo('Entre com uma conta para explorar e publicar fichas da comunidade.');
      return;
    }
    setCarregandoAcervo(true);
    setErroAcervo(null);
    try {
      const itens = await listarAcervo();
      setListaComunidade(itens);
    } catch (e) {
      setErroAcervo((e as Error).message || 'Não foi possível carregar o acervo agora.');
    } finally {
      setCarregandoAcervo(false);
    }
  };

  const abrirModalAcervo = (abaInicial: 'oneshot' | 'comunidade' = 'oneshot') => {
    setAbaAcervo(abaInicial);
    setBuscaAcervo('');
    setAcervoAberto(true);
    if (abaInicial === 'comunidade') {
      void carregarComunidade();
    }
  };

  const clonarTemplateOneShot = async (tpl: TemplateOneShot) => {
    setClonandoId(tpl.id);
    try {
      const novoId = await importarJson(user.uid, user.email ?? '', JSON.stringify(tpl.ficha));
      setAcervoAberto(false);
      router.push({ pathname: '/ficha/[id]', params: { id: novoId } });
    } catch (e) {
      avisar('Erro ao clonar', (e as Error).message);
    } finally {
      setClonandoId(null);
    }
  };

  const clonarItemComunidade = async (item: AcervoPersonagem) => {
    setClonandoId(item.id);
    try {
      const novoId = await importarJson(user.uid, user.email ?? '', item.fichaJson);
      setAcervoAberto(false);
      router.push({ pathname: '/ficha/[id]', params: { id: novoId } });
    } catch (e) {
      avisar('Erro ao clonar', (e as Error).message);
    } finally {
      setClonandoId(null);
    }
  };

  const excluirItemComunidade = async (item: AcervoPersonagem) => {
    try {
      await removerDoAcervo(item.id);
      setListaComunidade((atual) => atual.filter((x) => x.id !== item.id));
    } catch (e) {
      avisar('Erro ao remover', (e as Error).message);
    }
  };

  const abrirModalPublicar = (ficha: Ficha) => {
    const sugestaoAutor =
      (user.email ? user.email.split('@')[0] : '') || ficha.jogador || 'Aventureiro';
    setAutorInput(sugestaoAutor);
    setDescricaoInput('');
    setFichaParaPublicar(ficha);
  };

  const confirmarPublicacao = async () => {
    if (!fichaParaPublicar) return;
    setPublicando(true);
    try {
      await publicarNoAcervo({
        ficha: fichaParaPublicar,
        autorUid: user.uid,
        autorNome: autorInput,
        descricao:
          descricaoInput.trim() ||
          `Personagem ${[fichaParaPublicar.raca, fichaParaPublicar.classe].filter(Boolean).join(' ')} pronto para jogar.`,
      });
      setFichaParaPublicar(null);
      avisar('Publicado no Acervo', 'Sua ficha já está disponível para a comunidade clonar!');
    } catch (e) {
      avisar('Erro ao publicar', (e as Error).message);
    } finally {
      setPublicando(false);
    }
  };

  const pedirExclusao = (id: string) => {
    confirmarExclusaoFicha(async () => {
      try {
        await remover(id);
      } catch (e) {
        avisar('Erro ao excluir', (e as Error).message);
      }
    });
  };

  const abrirExport = (ficha: Ficha) => {
    setExportTitle(ficha.titulo || 'Ficha');
    setJsonText(serializarFichaJson(ficha));
    setModalMode('export');
  };

  const compartilharExport = async () => {
    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(jsonText);
      window.alert('JSON copiado para a área de transferência!');
      return;
    }
    await Share.share({
      title: `${exportTitle}.json`,
      message: jsonText,
    }).catch(() => {});
  };

  const confirmarImport = async () => {
    try {
      const novoId = await importarJson(user.uid, user.email ?? '', jsonText);
      setModalMode(null);
      setJsonText('');
      router.push({ pathname: '/ficha/[id]', params: { id: novoId } });
    } catch (e) {
      avisar('Erro ao importar', (e as Error).message);
    }
  };

  const termo = buscaAcervo.trim().toLowerCase();
  const templatesFiltrados = TEMPLATES_ONESHOT.filter((tpl) => {
    if (!termo) return true;
    const alvo = `${tpl.ficha.titulo} ${tpl.ficha.raca} ${tpl.ficha.classe} ${tpl.papel} ${tpl.resumo}`.toLowerCase();
    return alvo.includes(termo);
  });

  const comunidadeFiltrada = listaComunidade.filter((item) => {
    if (!termo) return true;
    const alvo = `${item.titulo} ${item.raca} ${item.classe} ${item.subclasse} ${item.autorNome} ${item.descricao}`.toLowerCase();
    return alvo.includes(termo);
  });

  return (
    <SafeAreaView edges={['left', 'right']} style={[styles.safe, { backgroundColor: t.background }]}>
      <View style={[styles.container, { maxWidth: isDesktop ? MaxDesktopWidth : MaxContentWidth }]}>
        <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: insets.bottom + 24, gap: 16 }}>
          {/* Hero Atmosferico Santuario Noturno */}
          <View
            style={[
              styles.heroBar,
              {
                backgroundColor: t.backgroundElement,
                borderColor: t.border,
              },
            ]}>
            <View style={isDesktop ? styles.heroRowDesktop : styles.heroColMobile}>
              <View style={{ flex: 1, gap: 3 }}>
                <Label style={{ color: t.primary, marginBottom: 0 }}>GRIMÓRIO DE PERSONAGENS</Label>
                <Txt serif bold style={{ fontSize: isDesktop ? 26 : 21 }}>
                  Salão da Companhia
                </Txt>
                {isDesktop ? (
                  <Txt style={{ color: t.textSecondary, fontSize: 13.5 }}>
                    Gerencie seus heróis, clone fichas prontas de One-Shot ou publique criações no Acervo da Comunidade.
                  </Txt>
                ) : null}
              </View>

              <TutorialTarget id="fichas-nova" style={styles.heroActions}>
                <Button title="Novo Herói" icon="add-circle-outline" onPress={() => router.push('/nova-ficha')} />
                <Button
                  title="Acervo"
                  icon="library-outline"
                  variant="ghost"
                  onPress={() => abrirModalAcervo('oneshot')}
                />
                <Button
                  title="Importar"
                  icon="code-slash-outline"
                  variant="ghost"
                  onPress={() => {
                    setJsonText('');
                    setModalMode('import');
                  }}
                />
                <Pressable
                  onPress={() => router.navigate('/(tabs)/mesa')}
                  style={[
                    styles.mesaShortcut,
                    {
                      borderColor: codigoMesa ? t.primary : t.border,
                      backgroundColor: codigoMesa ? t.primary : t.backgroundSelected,
                    },
                  ]}>
                  <Ionicons
                    name="dice-outline"
                    size={17}
                    color={codigoMesa ? t.onPrimary : t.primary}
                  />
                  <Text
                    style={{
                      color: codigoMesa ? t.onPrimary : t.text,
                      fontWeight: '700',
                      fontSize: 13,
                    }}>
                    {codigoMesa ? `Mesa: ${codigoMesa}` : 'Abrir Mesa'}
                  </Text>
                </Pressable>
              </TutorialTarget>
            </View>
          </View>

          {error ? <Txt style={{ color: t.danger }}>{error}</Txt> : null}

          {loading ? (
            <ActivityIndicator color={t.primary} style={{ marginTop: 32 }} />
          ) : (
            <View style={styles.mobileStack}>
              {!isDesktop ? (
                <View style={styles.summaryRow}>
                  <View style={[styles.summaryChip, { backgroundColor: t.backgroundElement, borderColor: t.border }]}>
                    <Label style={{ marginBottom: 0 }}>Minhas: {minhas.length}</Label>
                  </View>
                  <Pressable
                    onPress={() => router.navigate('/(tabs)/mesa')}
                    style={[styles.summaryChip, { backgroundColor: t.backgroundElement, borderColor: t.border }]}>
                    <Label style={{ marginBottom: 0, color: codigoMesa ? t.primary : t.textSecondary }}>
                      {codigoMesa ? `Sala Ativa: ${codigoMesa}` : 'Ir para Sala de Mesa'}
                    </Label>
                  </Pressable>
                </View>
              ) : null}

              {minhas.length === 0 && compartilhadas.length === 0 ? (
                <Card accent style={styles.emptyCard}>
                  <View style={[styles.emptyIcon, { backgroundColor: t.backgroundSelected, borderColor: t.primary }]}>
                    <MaterialCommunityIcons name="dice-d20" size={34} color={t.primary} />
                  </View>
                  <Txt serif bold style={{ fontSize: 20, textAlign: 'center' }}>
                    Nenhum herói no salão
                  </Txt>
                  <Txt style={{ color: t.textSecondary, textAlign: 'center', maxWidth: 420 }}>
                    Crie sua ficha do zero, escolha um personagem de One-Shot pronto para jogar ou explore o Acervo da Comunidade.
                  </Txt>
                  <View style={{ flexDirection: 'row', gap: 10, marginTop: 4, flexWrap: 'wrap', justifyContent: 'center' }}>
                    <Button
                      title="Criar Primeiro Herói"
                      icon="add-circle-outline"
                      onPress={() => router.push('/nova-ficha')}
                    />
                    <Button
                      title="Personagens Prontos"
                      icon="library-outline"
                      variant="ghost"
                      onPress={() => abrirModalAcervo('oneshot')}
                    />
                    <Button
                      title="Importar JSON"
                      icon="code-slash-outline"
                      variant="ghost"
                      onPress={() => {
                        setJsonText('');
                        setModalMode('import');
                      }}
                    />
                  </View>
                </Card>
              ) : null}

              {minhas.length > 0 ? (
                <View>
                  <SectionTitle
                    right={
                      !ehConvidadoLocal ? (
                        <Text style={{ color: t.textSecondary, fontSize: 11.5 }}>
                          Use o ícone de nuvem no card para publicar no Acervo
                        </Text>
                      ) : undefined
                    }>
                    Meus Personagens ({minhas.length})
                  </SectionTitle>
                  <View style={styles.cardsGrid}>
                    {minhas.map((f) => (
                      <FichaCard
                        key={f.id}
                        ficha={f}
                        compartilhada={false}
                        podePublicar={!ehConvidadoLocal && !f.id.startsWith('local-')}
                        isDesktop={isDesktop}
                        onPublicar={() => abrirModalPublicar(f)}
                        onDuplicar={() => void duplicar(f, user.uid, user.email ?? '')}
                        onExportar={() => abrirExport(f)}
                        onExcluir={() => pedirExclusao(f.id)}
                      />
                    ))}
                  </View>
                </View>
              ) : null}

              {compartilhadas.length > 0 ? (
                <View>
                  <SectionTitle>Compartilhadas Comigo ({compartilhadas.length})</SectionTitle>
                  <View style={styles.cardsGrid}>
                    {compartilhadas.map((f) => (
                      <FichaCard
                        key={f.id}
                        ficha={f}
                        compartilhada
                        podePublicar={false}
                        isDesktop={isDesktop}
                        onPublicar={() => {}}
                        onDuplicar={() => void duplicar(f, user.uid, user.email ?? '')}
                        onExportar={() => abrirExport(f)}
                        onExcluir={() => {}}
                      />
                    ))}
                  </View>
                </View>
              ) : null}
            </View>
          )}
        </ScrollView>
      </View>

      {/* MODAL DE PERSONAGENS PRONTOS (ONE-SHOT) E ACERVO DA COMUNIDADE */}
      <Modal
        visible={acervoAberto}
        transparent
        animationType="fade"
        onRequestClose={() => setAcervoAberto(false)}>
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.acervoModalCard,
              {
                maxHeight: Math.min(720, height - 48),
                backgroundColor: t.backgroundElement,
                borderColor: t.border,
              },
            ]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ flex: 1 }}>
                <Label style={{ color: t.primary, marginBottom: 0 }}>CLONAR EM 1 CLIQUE</Label>
                <Txt serif bold style={{ fontSize: 20 }}>
                  Personagens Prontos e Acervo
                </Txt>
              </View>
              <IconButton name="close" size={22} color={t.textSecondary} onPress={() => setAcervoAberto(false)} />
            </View>

            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable
                onPress={() => setAbaAcervo('oneshot')}
                style={[
                  styles.tabPill,
                  {
                    borderColor: abaAcervo === 'oneshot' ? t.primary : t.border,
                    backgroundColor: abaAcervo === 'oneshot' ? t.primary : t.backgroundSelected,
                  },
                ]}>
                <Ionicons
                  name="flash-outline"
                  size={15}
                  color={abaAcervo === 'oneshot' ? t.onPrimary : t.text}
                />
                <Text
                  style={{
                    color: abaAcervo === 'oneshot' ? t.onPrimary : t.text,
                    fontWeight: '700',
                    fontSize: 12.5,
                  }}>
                  One-Shot Prontos ({TEMPLATES_ONESHOT.length})
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  setAbaAcervo('comunidade');
                  void carregarComunidade();
                }}
                style={[
                  styles.tabPill,
                  {
                    borderColor: abaAcervo === 'comunidade' ? t.primary : t.border,
                    backgroundColor: abaAcervo === 'comunidade' ? t.primary : t.backgroundSelected,
                  },
                ]}>
                <Ionicons
                  name="people-outline"
                  size={15}
                  color={abaAcervo === 'comunidade' ? t.onPrimary : t.text}
                />
                <Text
                  style={{
                    color: abaAcervo === 'comunidade' ? t.onPrimary : t.text,
                    fontWeight: '700',
                    fontSize: 12.5,
                  }}>
                  Acervo da Comunidade
                </Text>
              </Pressable>
            </View>

            <TextInput
              value={buscaAcervo}
              onChangeText={setBuscaAcervo}
              placeholder="Filtrar por classe, raça, nome ou papel..."
              placeholderTextColor={t.textSecondary}
              style={[styles.searchInput, { borderColor: t.border, backgroundColor: t.input, color: t.text }]}
            />

            <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ gap: 10, paddingBottom: 6 }}>
              {abaAcervo === 'oneshot' ? (
                templatesFiltrados.length === 0 ? (
                  <Txt style={{ color: t.textSecondary, textAlign: 'center', paddingVertical: 20 }}>
                    Nenhum modelo encontrado para essa busca.
                  </Txt>
                ) : (
                  templatesFiltrados.map((tpl) => (
                    <View
                      key={tpl.id}
                      style={[styles.acervoItem, { backgroundColor: t.backgroundSelected, borderColor: t.border }]}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                        <View style={{ flex: 1, gap: 2 }}>
                          <Txt serif bold style={{ fontSize: 16 }}>
                            {tpl.ficha.titulo}
                          </Txt>
                          <Text style={{ color: t.primary, fontSize: 12, fontWeight: '700' }}>
                            {[tpl.ficha.raca, tpl.ficha.classe, `Nv ${tpl.ficha.nivel}`].filter(Boolean).join(' · ')} · {tpl.papel}
                          </Text>
                        </View>
                        <View style={[styles.lvlPill, { backgroundColor: t.backgroundElement, borderColor: t.border }]}>
                          <Text style={{ color: t.text, fontSize: 11, fontWeight: '800', fontFamily: Fonts.mono }}>
                            PV {tpl.ficha.pv?.total} · CA {tpl.ficha.ca}
                          </Text>
                        </View>
                      </View>
                      <Txt style={{ color: t.textSecondary, fontSize: 12.5 }}>{tpl.resumo}</Txt>
                      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginTop: 4 }}>
                        <Button
                          title={clonandoId === tpl.id ? 'Clonando...' : 'Usar esta Ficha'}
                          icon="download-outline"
                          disabled={clonandoId !== null}
                          onPress={() => void clonarTemplateOneShot(tpl)}
                        />
                      </View>
                    </View>
                  ))
                )
              ) : carregandoAcervo ? (
                <ActivityIndicator color={t.primary} style={{ marginVertical: 28 }} />
              ) : erroAcervo ? (
                <Txt style={{ color: t.danger, textAlign: 'center', paddingVertical: 20 }}>{erroAcervo}</Txt>
              ) : comunidadeFiltrada.length === 0 ? (
                <View style={{ alignItems: 'center', paddingVertical: 24, gap: 6 }}>
                  <Txt bold>Nenhuma ficha da comunidade encontrada</Txt>
                  <Txt style={{ color: t.textSecondary, fontSize: 12.5, textAlign: 'center' }}>
                    Seja o primeiro a publicar um herói clicando no ícone de nuvem em qualquer uma das suas fichas!
                  </Txt>
                </View>
              ) : (
                comunidadeFiltrada.map((item) => {
                  const ehAutor = item.autorUid === user.uid;
                  return (
                    <View
                      key={item.id}
                      style={[styles.acervoItem, { backgroundColor: t.backgroundSelected, borderColor: t.border }]}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                        <View style={{ flex: 1, gap: 2 }}>
                          <Txt serif bold style={{ fontSize: 16 }}>
                            {item.titulo}
                          </Txt>
                          <Text style={{ color: t.primary, fontSize: 12, fontWeight: '700' }}>
                            {[item.raca, item.classe, item.subclasse ? `(${item.subclasse})` : '', `Nv ${item.nivel}`]
                              .filter(Boolean)
                              .join(' · ')}
                          </Text>
                          <Text style={{ color: t.textSecondary, fontSize: 11.5 }}>
                            Criado por {item.autorNome}
                          </Text>
                        </View>
                        {ehAutor ? (
                          <IconButton
                            name="trash-outline"
                            size={18}
                            color={t.danger}
                            onPress={() => void excluirItemComunidade(item)}
                          />
                        ) : null}
                      </View>
                      {item.descricao ? (
                        <Txt style={{ color: t.textSecondary, fontSize: 12.5 }}>{item.descricao}</Txt>
                      ) : null}
                      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginTop: 4 }}>
                        <Button
                          title={clonandoId === item.id ? 'Clonando...' : 'Clonar para Minhas Fichas'}
                          icon="download-outline"
                          disabled={clonandoId !== null}
                          onPress={() => void clonarItemComunidade(item)}
                        />
                      </View>
                    </View>
                  );
                })
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* MODAL DE PUBLICACAO NO ACERVO DA COMUNIDADE */}
      <Modal
        visible={fichaParaPublicar !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setFichaParaPublicar(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: t.backgroundElement, borderColor: t.border }]}>
            <SectionTitle>Publicar no Acervo da Comunidade</SectionTitle>
            <Txt style={{ color: t.textSecondary, fontSize: 13 }}>
              Uma cópia limpa de <Txt bold>{fichaParaPublicar?.titulo}</Txt> (sem diário pessoal nem e-mails compartilhados) ficará disponível para outros jogadores clonarem.
            </Txt>

            <View style={{ gap: 4 }}>
              <Label style={{ marginBottom: 0 }}>Seu nome ou apelido de criador</Label>
              <TextInput
                value={autorInput}
                onChangeText={setAutorInput}
                placeholder="Ex.: Mestre Edu"
                placeholderTextColor={t.textSecondary}
                maxLength={40}
                style={[styles.searchInput, { borderColor: t.border, backgroundColor: t.input, color: t.text }]}
              />
            </View>

            <View style={{ gap: 4 }}>
              <Label style={{ marginBottom: 0 }}>Resumo do estilo de jogo / build (opcional)</Label>
              <TextInput
                value={descricaoInput}
                onChangeText={setDescricaoInput}
                multiline
                maxLength={220}
                placeholder="Ex.: Paladino focado em defesa do grupo e magias de suporte para aventuras de nível 3."
                placeholderTextColor={t.textSecondary}
                style={[
                  styles.jsonBox,
                  { height: 90, borderColor: t.border, backgroundColor: t.input, color: t.text },
                ]}
              />
            </View>

            <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
              <View style={{ flex: 1 }}>
                <Button title="Cancelar" variant="ghost" onPress={() => setFichaParaPublicar(null)} />
              </View>
              <View style={{ flex: 1 }}>
                <Button
                  title={publicando ? 'Publicando...' : 'Publicar Ficha'}
                  icon="cloud-upload-outline"
                  disabled={publicando || !autorInput.trim()}
                  onPress={() => void confirmarPublicacao()}
                />
              </View>
            </View>
          </View>
        </View>
      </Modal>

      {/* MODAL DE IMPORTAR / EXPORTAR JSON */}
      <Modal
        visible={modalMode !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setModalMode(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: t.backgroundElement, borderColor: t.border }]}>
            <SectionTitle>
              {modalMode === 'export' ? `Exportar JSON: ${exportTitle}` : 'Importar Ficha (JSON)'}
            </SectionTitle>
            <Label>
              {modalMode === 'export'
                ? 'Copie ou compartilhe o JSON abaixo para salvar backup:'
                : 'Cole abaixo o conteúdo JSON de uma ficha exportada:'}
            </Label>
            <TextInput
              value={jsonText}
              onChangeText={setJsonText}
              editable={modalMode === 'import'}
              selectTextOnFocus
              multiline
              placeholder='{"titulo": "Thorin", ...}'
              placeholderTextColor={t.textSecondary}
              style={[styles.jsonBox, { borderColor: t.border, backgroundColor: t.input, color: t.text }]}
            />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <Button title="Fechar" variant="ghost" onPress={() => setModalMode(null)} />
              </View>
              <View style={{ flex: 1 }}>
                {modalMode === 'export' ? (
                  <Button
                    title={Platform.OS === 'web' ? 'Copiar JSON' : 'Compartilhar'}
                    onPress={compartilharExport}
                  />
                ) : (
                  <Button title="Importar" onPress={confirmarImport} disabled={!jsonText.trim()} />
                )}
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { flex: 1, width: '100%', alignSelf: 'center' },
  heroBar: {
    padding: 18,
    borderRadius: 20,
    borderWidth: 1,
  },
  heroRowDesktop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 20 },
  heroColMobile: { gap: 12 },
  heroActions: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  mobileStack: { gap: 16 },
  initialsBadge: {
    width: 46,
    height: 46,
    borderRadius: 13,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  lvlPill: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  tacticalGrid: { flexDirection: 'row', gap: 8 },
  tacticalBox: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 7,
    alignItems: 'center',
    gap: 1,
  },
  hpMiniTrack: { height: 7, borderRadius: 999, overflow: 'hidden', width: '100%' },
  summaryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  summaryChip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 },
  emptyCard: { alignItems: 'center', paddingVertical: 32, gap: 10 },
  emptyIcon: {
    width: 68,
    height: 68,
    borderRadius: 20,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  cardsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  gridCardWrap: { width: '48.6%', minWidth: 270, flexGrow: 1 },
  fullCardWrap: { width: '100%' },
  card: { gap: 12, marginBottom: 0 },
  cardTopRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingTop: 8,
  },
  mesaShortcut: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.68)', justifyContent: 'center', padding: 16 },
  modalCard: { width: '100%', maxWidth: 520, alignSelf: 'center', borderRadius: 20, borderWidth: 1, padding: 18, gap: 10 },
  acervoModalCard: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
    gap: 12,
  },
  tabPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 9,
    paddingHorizontal: 10,
  },
  searchInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13.5,
  },
  acervoItem: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 13,
    gap: 6,
  },
  jsonBox: { borderWidth: 1, borderRadius: 12, padding: 10, fontSize: 12, height: 220, textAlignVertical: 'top' },
});
