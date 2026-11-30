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
import { useAuthStore } from '@/store/useAuthStore';
import { useDiceStore } from '@/store/useDiceStore';
import {
  confirmarExclusaoFicha,
  serializarFichaJson,
  useFichasListStore,
} from '@/store/useFichasListStore';
import { Ficha } from '@/types/ficha';
import { cdMagia, fmt, iniciativa, intuicaoPassiva, percepcaoPassiva } from '@/utils/calc';

function FichaCard({
  ficha,
  compartilhada,
  isDesktop,
  onDuplicar,
  onExportar,
  onExcluir,
}: {
  ficha: Ficha;
  compartilhada: boolean;
  isDesktop: boolean;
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

        {/* 3 Caixas Taticas Rapidas do Prototipo 6: CA, Iniciativa e Percepcao Passiva */}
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

function EscudoMestreCard({ ficha }: { ficha: Ficha }) {
  const t = useTheme();
  const razao = ficha.pv.total > 0 ? ficha.pv.atual / ficha.pv.total : 0;
  const corPv = razao <= 0.25 ? t.danger : razao <= 0.5 ? '#38BDF8' : t.success;
  const cd = cdMagia(ficha);

  return (
    <Pressable
      onPress={() => router.push({ pathname: '/ficha/[id]', params: { id: ficha.id } })}
      style={[styles.dmCard, { backgroundColor: t.backgroundElement, borderColor: t.border }]}>
      <View style={styles.dmHead}>
        <View style={{ flex: 1 }}>
          <Txt serif bold style={{ fontSize: 16 }} numberOfLines={1}>
            {ficha.titulo || 'Sem nome'}
          </Txt>
          <Label style={{ marginBottom: 0 }}>
            {[ficha.raca, ficha.classe, `Nv ${ficha.nivel}`].filter(Boolean).join(' · ')}
          </Label>
        </View>
        {ficha.inspiracao ? <Ionicons name="sparkles" size={16} color={t.primary} /> : null}
      </View>

      <View style={{ marginVertical: 6 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 3 }}>
          <Label style={{ marginBottom: 0 }}>PV</Label>
          <Text style={{ color: corPv, fontFamily: Fonts.mono, fontWeight: '800', fontSize: 14 }}>
            {ficha.pv.atual}/{ficha.pv.total}
            {ficha.pv.temp > 0 ? ` (+${ficha.pv.temp})` : ''}
          </Text>
        </View>
        <View style={[styles.dmBar, { backgroundColor: t.backgroundSelected }]}>
          <View style={{ width: `${Math.min(100, razao * 100)}%`, height: '100%', backgroundColor: corPv }} />
        </View>
      </View>

      <View style={styles.dmStatsGrid}>
        <View style={[styles.dmStatBox, { backgroundColor: t.backgroundSelected, borderColor: t.border }]}>
          <Txt mono bold>{ficha.ca}</Txt>
          <Label style={{ marginBottom: 0, fontSize: 9 }}>CA</Label>
        </View>
        <View style={[styles.dmStatBox, { backgroundColor: t.backgroundSelected, borderColor: t.border }]}>
          <Txt mono bold>{fmt(iniciativa(ficha))}</Txt>
          <Label style={{ marginBottom: 0, fontSize: 9 }}>Inic.</Label>
        </View>
        <View style={[styles.dmStatBox, { backgroundColor: t.backgroundSelected, borderColor: t.border }]}>
          <Txt mono bold>{percepcaoPassiva(ficha)}</Txt>
          <Label style={{ marginBottom: 0, fontSize: 9 }}>Percep. P.</Label>
        </View>
        <View style={[styles.dmStatBox, { backgroundColor: t.backgroundSelected, borderColor: t.border }]}>
          <Txt mono bold>{intuicaoPassiva(ficha)}</Txt>
          <Label style={{ marginBottom: 0, fontSize: 9 }}>Intui. P.</Label>
        </View>
        {cd > 0 ? (
          <View style={[styles.dmStatBox, { backgroundColor: t.backgroundSelected, borderColor: t.border }]}>
            <Txt mono bold>{cd}</Txt>
            <Label style={{ marginBottom: 0, fontSize: 9 }}>CD Magia</Label>
          </View>
        ) : null}
      </View>

      {ficha.concentrando ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 }}>
          <Ionicons name="flash" size={13} color={t.primary} />
          <Text style={{ color: t.primary, fontSize: 12, fontWeight: '700' }} numberOfLines={1}>
            Conc: {ficha.concentrando}
          </Text>
        </View>
      ) : null}
      {(ficha.condicoes?.length ?? 0) > 0 || (ficha.exaustao ?? 0) > 0 ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
          <Ionicons name="warning-outline" size={13} color={t.danger} />
          <Text style={{ color: t.danger, fontSize: 12, fontWeight: '700' }} numberOfLines={1}>
            {[...(ficha.condicoes ?? []), (ficha.exaustao ?? 0) > 0 ? `Exaustão ${ficha.exaustao}` : ''].filter(Boolean).join(', ')}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}

export default function FichasScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isDesktop = width >= DesktopBreakpoint;
  const user = useAuthStore((s) => s.user)!;
  const { minhas, compartilhadas, loading, error, start, stop, remover, duplicar, importarJson } =
    useFichasListStore();
  const {
    codigoMesa,
    dadosMesa,
    conectarMesa,
    desconectarMesa,
    adicionarIniciativaManual,
    avancarTurnoMesa,
    limparIniciativasMesa,
  } = useDiceStore();

  const [modoEscudoMestre, setModoEscudoMestre] = useState(false);
  const [inputMesa, setInputMesa] = useState(codigoMesa ?? '');
  const [nomeInimigo, setNomeInimigo] = useState('');
  const [iniInimigo, setIniInimigo] = useState('12');
  const [modalMode, setModalMode] = useState<'import' | 'export' | null>(null);
  const [jsonText, setJsonText] = useState('');
  const [exportTitle, setExportTitle] = useState('');

  useEffect(() => {
    start(user.uid, user.email ?? '');
    return stop;
  }, [user.uid, user.email, start, stop]);

  const pedirExclusao = (id: string) => {
    confirmarExclusaoFicha(async () => {
      try {
        await remover(id);
      } catch (e) {
        Alert.alert('Erro ao excluir', (e as Error).message);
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
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.alert((e as Error).message);
      } else {
        Alert.alert('Erro ao importar', (e as Error).message);
      }
    }
  };

  const todasFichasGrupo = [...compartilhadas, ...minhas];

  const painelMesa = (
    <Card style={{ marginBottom: 0 }}>
      <SectionTitle
        right={
          codigoMesa ? (
            <Text style={{ color: t.success, fontSize: 12, fontWeight: '800' }}>● {codigoMesa}</Text>
          ) : undefined
        }>
        Ordem de Combate e Sala
      </SectionTitle>

      <View style={{ flexDirection: 'row', gap: 8 }}>
        <TextInput
          value={codigoMesa ?? inputMesa}
          editable={!codigoMesa}
          onChangeText={setInputMesa}
          placeholder="Código (ex.: MESA-D20)"
          placeholderTextColor={t.textSecondary}
          autoCapitalize="characters"
          style={[styles.mesaInput, { borderColor: t.border, backgroundColor: t.input, color: t.text }]}
        />
        {codigoMesa ? (
          <Button title="Sair" variant="ghost" onPress={desconectarMesa} />
        ) : (
          <Button
            title="Conectar"
            onPress={() => conectarMesa(inputMesa)}
            disabled={!inputMesa.trim()}
          />
        )}
      </View>

      {codigoMesa && dadosMesa ? (
        <View style={{ marginTop: 12, gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Label style={{ marginBottom: 0 }}>Fila de Iniciativa</Label>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              <Pressable
                onPress={() => void avancarTurnoMesa()}
                style={[styles.miniPillBtn, { backgroundColor: t.primary }]}>
                <Text style={{ color: t.onPrimary, fontSize: 11, fontWeight: '800' }}>Próximo Turno</Text>
              </Pressable>
              {dadosMesa.iniciativas.length > 0 ? (
                <Pressable
                  onPress={() => void limparIniciativasMesa()}
                  style={[styles.miniPillBtn, { backgroundColor: t.backgroundSelected }]}>
                  <Text style={{ color: t.textSecondary, fontSize: 11, fontWeight: '700' }}>Limpar</Text>
                </Pressable>
              ) : null}
            </View>
          </View>

          {dadosMesa.iniciativas.length === 0 ? (
            <Txt style={{ fontSize: 13, color: t.textSecondary }}>
              Role Iniciativa em qualquer ficha conectada na sala {codigoMesa} para entrar na fila.
            </Txt>
          ) : (
            <View style={{ gap: 6 }}>
              {dadosMesa.iniciativas.map((item, idx) => {
                const ativo = idx === dadosMesa.turnoIdx;
                return (
                  <View
                    key={item.id}
                    style={[
                      styles.iniRow,
                      {
                        borderColor: ativo ? t.primary : 'transparent',
                        backgroundColor: ativo ? t.backgroundSelected : t.input,
                      },
                    ]}>
                    <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      {ativo ? <Ionicons name="play" size={12} color={t.primary} /> : null}
                      <Txt bold={ativo} style={{ fontSize: 14 }}>{item.nome}</Txt>
                    </View>
                    <Txt mono bold style={{ color: ativo ? t.primary : t.text }}>
                      {item.valor}
                    </Txt>
                  </View>
                );
              })}
            </View>
          )}

          <View style={{ flexDirection: 'row', gap: 6 }}>
            <TextInput
              value={nomeInimigo}
              onChangeText={setNomeInimigo}
              placeholder="Monstro/NPC..."
              placeholderTextColor={t.textSecondary}
              style={[styles.mesaInput, { borderColor: t.border, backgroundColor: t.input, color: t.text, flex: 2 }]}
            />
            <TextInput
              value={iniInimigo}
              onChangeText={setIniInimigo}
              keyboardType="numbers-and-punctuation"
              placeholder="Inic."
              placeholderTextColor={t.textSecondary}
              style={[styles.mesaInput, { borderColor: t.border, backgroundColor: t.input, color: t.text, width: 58, textAlign: 'center' }]}
            />
            <Button
              title="+ Fila"
              onPress={() => {
                void adicionarIniciativaManual(nomeInimigo, parseInt(iniInimigo, 10) || 10);
                setNomeInimigo('');
              }}
              disabled={!nomeInimigo.trim()}
            />
          </View>

          {(dadosMesa.rolagens ?? []).length > 0 ? (
            <View style={{ gap: 6, paddingTop: 8, borderTopWidth: 1, borderTopColor: t.border }}>
              <Label style={{ marginBottom: 0 }}>Últimas Rolagens na Sala</Label>
              {dadosMesa.rolagens.slice(0, 4).map((r) => (
                <View
                  key={r.id}
                  style={[styles.feedRow, { backgroundColor: t.backgroundSelected }]}>
                  <Text numberOfLines={1} style={{ flex: 1, color: t.text, fontSize: 12.5 }}>
                    <Text style={{ fontWeight: '700' }}>{r.personagem}</Text> · {r.titulo}
                  </Text>
                  <Txt mono bold style={{ color: t.primary, fontSize: 14 }}>{r.total}</Txt>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      ) : (
        <Txt style={{ fontSize: 12.5, color: t.textSecondary, marginTop: 8 }}>
          Conecte um código de sala para sincronizar iniciativa e rolagens ao vivo com a mesa.
        </Txt>
      )}
    </Card>
  );

  return (
    <SafeAreaView edges={['left', 'right']} style={[styles.safe, { backgroundColor: t.background }]}>
      <View style={[styles.container, { maxWidth: isDesktop ? MaxDesktopWidth : MaxContentWidth }]}>
        <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: insets.bottom + 24, gap: 16 }}>
          {/* Hero Atmosférico Santuário Noturno */}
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
                <Label style={{ color: t.primary, marginBottom: 0 }}>CAMPANHA EM TEMPO REAL</Label>
                <Txt serif bold style={{ fontSize: isDesktop ? 26 : 21 }}>
                  Salão da Companhia
                </Txt>
                {isDesktop ? (
                  <Txt style={{ color: t.textSecondary, fontSize: 13.5 }}>
                    Cartas com resumo tático imediato (PV, CA, Iniciativa e Percepção Passiva) e sincronia com a sala.
                  </Txt>
                ) : null}
              </View>

              <TutorialTarget id="fichas-nova" style={styles.heroActions}>
                <Button title="Novo Herói" icon="add-circle-outline" onPress={() => router.push('/nova-ficha')} />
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
                  onPress={() => setModoEscudoMestre((v) => !v)}
                  style={[
                    styles.dmToggle,
                    {
                      borderColor: modoEscudoMestre ? t.primary : t.border,
                      backgroundColor: modoEscudoMestre ? t.primary : t.backgroundSelected,
                    },
                  ]}>
                  <Ionicons
                    name="shield-half"
                    size={17}
                    color={modoEscudoMestre ? t.onPrimary : t.primary}
                  />
                  <Text
                    style={{
                      color: modoEscudoMestre ? t.onPrimary : t.text,
                      fontWeight: '700',
                      fontSize: 13,
                    }}>
                    Mestre
                  </Text>
                </Pressable>
              </TutorialTarget>
            </View>
          </View>

          {error ? <Txt style={{ color: t.danger }}>{error}</Txt> : null}

          {loading ? (
            <ActivityIndicator color={t.primary} style={{ marginTop: 32 }} />
          ) : modoEscudoMestre ? (
            <View style={{ gap: 14 }}>
              {painelMesa}
              <SectionTitle>Escudo do Mestre ({todasFichasGrupo.length})</SectionTitle>
              {todasFichasGrupo.length === 0 ? <Label>Nenhuma ficha disponível.</Label> : null}
              <View style={styles.dmGrid}>
                {todasFichasGrupo.map((f) => (
                  <EscudoMestreCard key={f.id} ficha={f} />
                ))}
              </View>
            </View>
          ) : (
            <View style={isDesktop ? styles.desktopSplit : styles.mobileStack}>
              <View style={isDesktop ? styles.desktopMainCol : styles.mobileStack}>
                {!isDesktop ? (
                  <View style={styles.summaryRow}>
                    <View style={[styles.summaryChip, { backgroundColor: t.backgroundElement, borderColor: t.border }]}>
                      <Label style={{ marginBottom: 0 }}>Minhas: {minhas.length}</Label>
                    </View>
                    <View style={[styles.summaryChip, { backgroundColor: t.backgroundElement, borderColor: t.border }]}>
                      <Label style={{ marginBottom: 0, color: codigoMesa ? t.primary : t.textSecondary }}>
                        {codigoMesa ? `Mesa: ${codigoMesa}` : 'Mesa: Offline'}
                      </Label>
                    </View>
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
                    <Txt style={{ color: t.textSecondary, textAlign: 'center', maxWidth: 380 }}>
                      Crie sua primeira ficha oficial do 5etools, em modo Homebrew ou importe um JSON.
                    </Txt>
                    <View style={{ flexDirection: 'row', gap: 10, marginTop: 4, flexWrap: 'wrap', justifyContent: 'center' }}>
                      <Button
                        title="Criar Primeiro Herói"
                        icon="add-circle-outline"
                        onPress={() => router.push('/nova-ficha')}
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
                    {isDesktop ? <SectionTitle>Meus Personagens ({minhas.length})</SectionTitle> : null}
                    <View style={styles.cardsGrid}>
                      {minhas.map((f) => (
                        <FichaCard
                          key={f.id}
                          ficha={f}
                          compartilhada={false}
                          isDesktop={isDesktop}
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
                          isDesktop={isDesktop}
                          onDuplicar={() => void duplicar(f, user.uid, user.email ?? '')}
                          onExportar={() => abrirExport(f)}
                          onExcluir={() => {}}
                        />
                      ))}
                    </View>
                  </View>
                ) : null}
              </View>

              {/* Painel Direito de Combate/Sala Sempre Visivel no Desktop (Prototipo 6) */}
              {isDesktop ? <View style={styles.desktopSideCol}>{painelMesa}</View> : null}
            </View>
          )}
        </ScrollView>
      </View>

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
  desktopSplit: { flexDirection: 'row', alignItems: 'flex-start', gap: 18 },
  desktopMainCol: { flex: 1.9, minWidth: 0, gap: 16 },
  desktopSideCol: { flex: 1, minWidth: 300 },
  mobileStack: { gap: 12 },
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
  dmToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  dmGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  dmCard: { width: '48%', flexGrow: 1, minWidth: 250, borderWidth: 1, borderRadius: 18, padding: 14 },
  dmHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dmBar: { height: 7, borderRadius: 4, overflow: 'hidden' },
  dmStatsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  dmStatBox: { flex: 1, minWidth: 44, borderWidth: 1, borderRadius: 10, paddingVertical: 5, alignItems: 'center' },
  mesaInput: { flex: 1, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9, fontSize: 14 },
  miniPillBtn: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  iniRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9 },
  feedRow: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 7 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', justifyContent: 'center', padding: 18 },
  modalCard: { width: '100%', maxWidth: 520, alignSelf: 'center', borderRadius: 20, borderWidth: 1, padding: 18, gap: 10 },
  jsonBox: { borderWidth: 1, borderRadius: 12, padding: 10, fontSize: 12, height: 220, textAlignVertical: 'top' },
});
