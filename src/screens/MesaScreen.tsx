import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Alert,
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

import { DiceRollerOverlay } from '@/components/DiceRollerOverlay';
import {
  CalculadoraEncontrosCard,
  DivisorTesouroCard,
  EstatisticasSessaoStrip,
  GeradorImprovisoCard,
  SussurrosCard,
} from '@/components/FerramentasMestreCard';
import { Button, Card, IconButton, Label, SectionTitle, Txt } from '@/components/ficha-ui';
import { Selector } from '@/components/selector';
import { TutorialTarget } from '@/components/TutorialTarget';
import { DesktopBreakpoint, Fonts, MaxContentWidth, MaxDesktopWidth } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { Monster5e, listarMonstros, resumoMonstro } from '@/services/5etools';
import { atualizarCampos } from '@/services/fichas';
import { atualizarCamposLocal } from '@/services/fichasLocal';
import { CategoriaPista, LootMesaItem, estadoSaudeMonstro } from '@/services/mesa';
import { useAuthStore } from '@/store/useAuthStore';
import { useDiceStore } from '@/store/useDiceStore';
import { useFichasListStore } from '@/store/useFichasListStore';
import { Ficha } from '@/types/ficha';
import { calcularCa, cdMagia, fmt, iniciativa, intuicaoPassiva, modificador, percepcaoPassiva, uid } from '@/utils/calc';

const DADOS_RAPIDOS = [4, 6, 8, 10, 12, 20, 100];

function EscudoGrupoCard({ ficha }: { ficha: Ficha }) {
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
          <Txt mono bold>{calcularCa(ficha)}</Txt>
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

export default function MesaScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isDesktop = width >= DesktopBreakpoint;
  const user = useAuthStore((s) => s.user)!;
  const minhas = useFichasListStore((s) => s.minhas);
  const compartilhadas = useFichasListStore((s) => s.compartilhadas);
  const start = useFichasListStore((s) => s.start);

  const codigoMesa = useDiceStore((s) => s.codigoMesa);
  const dadosMesa = useDiceStore((s) => s.dadosMesa);
  const efeitosAtivos = useDiceStore((s) => s.efeitosAtivos);
  const rolagemOculta = useDiceStore((s) => s.rolagemOculta);
  const fichaAtivaMesaId = useDiceStore((s) => s.fichaAtivaMesaId);
  const historico = useDiceStore((s) => s.historico);
  const toggleEfeitos = useDiceStore((s) => s.toggleEfeitos);
  const setRolagemOculta = useDiceStore((s) => s.setRolagemOculta);
  const setFichaAtivaMesaId = useDiceStore((s) => s.setFichaAtivaMesaId);
  const conectarMesa = useDiceStore((s) => s.conectarMesa);
  const definirMestreSala = useDiceStore((s) => s.definirMestreSala);
  const desconectarMesa = useDiceStore((s) => s.desconectarMesa);
  const adicionarIniciativaManual = useDiceStore((s) => s.adicionarIniciativaManual);
  const adicionarLoteIniciativaMesa = useDiceStore((s) => s.adicionarLoteIniciativaMesa);
  const alterarPvIniciativaMesa = useDiceStore((s) => s.alterarPvIniciativaMesa);
  const removerIniciativaMesa = useDiceStore((s) => s.removerIniciativaMesa);
  const avancarTurnoMesa = useDiceStore((s) => s.avancarTurnoMesa);
  const limparIniciativasMesa = useDiceStore((s) => s.limparIniciativasMesa);
  const adicionarLootNaMesa = useDiceStore((s) => s.adicionarLootNaMesa);
  const adicionarLoteLootMesa = useDiceStore((s) => s.adicionarLoteLootMesa);
  const marcarLootColetado = useDiceStore((s) => s.marcarLootColetado);
  const limparLootColetados = useDiceStore((s) => s.limparLootColetados);
  const adicionarPistaNaMesa = useDiceStore((s) => s.adicionarPistaNaMesa);
  const alternarRevelacaoPistaMesa = useDiceStore((s) => s.alternarRevelacaoPistaMesa);
  const removerPistaMesa = useDiceStore((s) => s.removerPistaMesa);
  const enviarSussurroMesa = useDiceStore((s) => s.enviarSussurroMesa);
  const removerSussurroMesa = useDiceStore((s) => s.removerSussurroMesa);
  const rolarD20 = useDiceStore((s) => s.rolarD20);
  const rolarFormula = useDiceStore((s) => s.rolarFormula);
  const setBandejaAberta = useDiceStore((s) => s.setBandejaAberta);

  const [papelMesa, setPapelMesa] = useState<'jogador' | 'mestre'>('jogador');
  const [abaMesa, setAbaMesa] = useState<'combate' | 'mural' | 'loot' | 'escudo'>('combate');
  const [inputMesa, setInputMesa] = useState(codigoMesa ?? '');

  // Campos do Mural de Pistas / NPCs / Missoes
  const [catPista, setCatPista] = useState<CategoriaPista>('pista');
  const [tituloPista, setTituloPista] = useState('');
  const [textoPista, setTextoPista] = useState('');
  const [filtroMural, setFiltroMural] = useState<'todas' | CategoriaPista>('todas');

  // Campos de Monstros / Iniciativa (Mestre)
  const [nomeMonstro, setNomeMonstro] = useState('');
  const [iniMonstro, setIniMonstro] = useState('12');
  const [pvMonstro, setPvMonstro] = useState('30');
  const [caMonstro, setCaMonstro] = useState('14');
  const [monstros5e, setMonstros5e] = useState<Monster5e[] | null>(null);
  const [mostrarBestiario, setMostrarBestiario] = useState(false);

  // Campos de Bau de Loot (Mestre)
  const [tipoLoot, setTipoLoot] = useState<'moeda' | 'item'>('moeda');
  const [moedaLoot, setMoedaLoot] = useState<'po' | 'pp' | 'pc'>('po');
  const [qtdLoot, setQtdLoot] = useState('50');
  const [nomeLoot, setNomeLoot] = useState('');
  const [descLoot, setDescLoot] = useState('');

  useEffect(() => {
    if (minhas.length === 0) {
      start(user.uid, user.email ?? '');
    }
  }, [user.uid, user.email, minhas.length, start]);

  useEffect(() => {
    if (!fichaAtivaMesaId && minhas.length > 0) {
      setFichaAtivaMesaId(minhas[0].id);
    }
  }, [fichaAtivaMesaId, minhas, setFichaAtivaMesaId]);

  useEffect(() => {
    if (mostrarBestiario && !monstros5e) {
      listarMonstros()
        .then(setMonstros5e)
        .catch(() => setMonstros5e([]));
    }
  }, [mostrarBestiario, monstros5e]);

  const fichaAtiva = minhas.find((f) => f.id === fichaAtivaMesaId) ?? minhas[0] ?? null;
  const todasFichasGrupo = [...compartilhadas, ...minhas];

  const nomeMestreUsuario =
    (user.email ? user.email.split('@')[0] : '') || fichaAtiva?.jogador || 'Mestre';

  // Trava de 1 unico Mestre por sala conectada:
  // Antes de criar ou entrar em uma sala, nao exibe controles de Visao de Mestre/Jogador.
  const mestreUidSala = dadosMesa?.mestreUid ?? null;
  const souMestreDaSala = codigoMesa ? !!mestreUidSala && mestreUidSala === user.uid : false;
  const salaSemMestre = !!codigoMesa && !!dadosMesa && !mestreUidSala;
  const visaoMestrePermitida = !!codigoMesa && souMestreDaSala;
  const papelEfetivo: 'jogador' | 'mestre' = visaoMestrePermitida ? papelMesa : 'jogador';
  const abaEfetiva: 'combate' | 'mural' | 'loot' | 'escudo' =
    !visaoMestrePermitida && abaMesa === 'escudo' ? 'combate' : abaMesa;

  const avisar = (titulo: string, msg: string) => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') window.alert(`${titulo}: ${msg}`);
    else Alert.alert(titulo, msg);
  };

  const copiarCodigoSala = async () => {
    if (!codigoMesa) return;
    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(codigoMesa);
      window.alert(`Código ${codigoMesa} copiado!`);
    } else {
      await Share.share({ message: `Entre na nossa sala no Fichas D&D com o código: ${codigoMesa}` });
    }
  };

  const adicionarMonstroBestiario = async (m: Monster5e | null) => {
    if (!m) return;
    const rm = resumoMonstro(m);
    const modDes = modificador(m.dex ?? 10);
    const iniRolada = 1 + Math.floor(Math.random() * 20) + modDes;
    await adicionarIniciativaManual(m.name, iniRolada, {
      ehMonstro: true,
      pvTotal: rm.pv,
      ca: rm.ca,
    });
    setMostrarBestiario(false);
  };

  const coletarLoot = async (loot: LootMesaItem) => {
    if (!fichaAtiva) {
      avisar('Sem ficha selecionada', 'Crie ou selecione um personagem acima para receber o loot.');
      return;
    }

    try {
      // Reserva atomicamente no Firestore ANTES de creditar na ficha para evitar duplicacao de loot
      await marcarLootColetado(loot.id, fichaAtiva.titulo || 'Aventureiro');
      const gravar = fichaAtiva.id.startsWith('local-') ? atualizarCamposLocal : atualizarCampos;
      if (loot.tipo === 'moeda') {
        const chave = loot.moeda ?? 'po';
        const atualMoeda = fichaAtiva.moedas?.[chave] ?? 0;
        await gravar(fichaAtiva.id, { [`moedas.${chave}`]: atualMoeda + loot.quantidade });
      } else {
        const itensAtuais = fichaAtiva.itensEquipamento ?? [];
        await gravar(fichaAtiva.id, {
          itensEquipamento: [
            ...itensAtuais,
            {
              id: uid(),
              nome: loot.nome,
              qtd: String(loot.quantidade || 1),
              ...(loot.descricao ? { descricao: loot.descricao } : {}),
            },
          ],
        });
      }
    } catch (e) {
      avisar('Erro ao coletar', (e as Error).message);
    }
  };

  const criarSalaComoMestre = () => {
    if (user.isLocalGuest) {
      avisar('Modo Convidado Offline', 'Entre com uma conta no Login para sincronizar salas multiplayer online.');
      return;
    }
    const digitado = inputMesa.trim().toUpperCase();
    let codigoAlvo = digitado;
    if (!codigoAlvo) {
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      let sufixo = '';
      for (let i = 0; i < 4; i++) sufixo += chars[Math.floor(Math.random() * chars.length)];
      codigoAlvo = `MESA-${sufixo}`;
    }
    setInputMesa(codigoAlvo);
    setPapelMesa('mestre');
    conectarMesa(codigoAlvo, { uid: user.uid, nome: nomeMestreUsuario });
  };

  const entrarNaSalaComoJogador = () => {
    if (!inputMesa.trim()) return;
    if (user.isLocalGuest) {
      avisar('Modo Convidado Offline', 'Entre com uma conta no Login para sincronizar salas multiplayer online.');
      return;
    }
    setPapelMesa('jogador');
    conectarMesa(inputMesa, null);
  };

  const assumirMestreDaSala = async () => {
    try {
      await definirMestreSala({ uid: user.uid, nome: nomeMestreUsuario });
      setPapelMesa('mestre');
    } catch (e) {
      avisar('Não foi possível assumir como Mestre', (e as Error).message);
    }
  };

  const liberarCargoMestre = async () => {
    try {
      await definirMestreSala(null);
      setPapelMesa('jogador');
    } catch (e) {
      avisar('Erro ao liberar cargo', (e as Error).message);
    }
  };

  const inputStyle = [styles.input, { borderColor: t.border, backgroundColor: t.input, color: t.text }];

  return (
    <SafeAreaView edges={['left', 'right']} style={{ flex: 1, backgroundColor: t.background }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          padding: 12,
          paddingBottom: insets.bottom + 28,
          width: '100%',
          maxWidth: isDesktop ? MaxDesktopWidth : MaxContentWidth,
          alignSelf: 'center',
          gap: 12,
        }}>
        {/* CABECALHO DE CONEXAO E PAPEL NA SESSAO */}
        <Card style={{ marginBottom: 0 }}>
          <View style={isDesktop ? styles.topRowDesktop : styles.topColMobile}>
            <View style={{ flex: isDesktop ? 1 : undefined, gap: 2 }}>
              <Label style={{ color: t.primary, marginBottom: 0 }}>SESSÃO MULTIPLAYER EM TEMPO REAL</Label>
              <Txt serif bold style={{ fontSize: isDesktop ? 24 : 20 }}>
                {codigoMesa ? `Sala ${codigoMesa}` : 'Mesa de RPG'}
              </Txt>
              <Txt style={{ color: t.textSecondary, fontSize: 12.5 }}>
                Iniciativa compartilhada, monstros com PV oculto, baú de recompensas e rolagens ao vivo.
              </Txt>
            </View>

            <TutorialTarget
              id="mesa-conexao"
              style={isDesktop ? styles.connectDesktop : styles.connectMobile}>
              {codigoMesa ? (
                <View style={styles.connectRow}>
                  <Button
                    title={`Copiar (${codigoMesa})`}
                    icon="copy-outline"
                    variant="ghost"
                    compact={!isDesktop}
                    style={!isDesktop ? { flex: 1 } : undefined}
                    onPress={copiarCodigoSala}
                  />
                  <Button
                    title="Sair"
                    icon="exit-outline"
                    variant="danger"
                    compact={!isDesktop}
                    style={!isDesktop ? { flex: 0.7 } : undefined}
                    onPress={desconectarMesa}
                  />
                </View>
              ) : (
                <>
                  <View style={styles.connectRow}>
                    <TextInput
                      value={inputMesa}
                      onChangeText={setInputMesa}
                      placeholder="Código (ex.: MESA-D20)"
                      placeholderTextColor={t.textSecondary}
                      autoCapitalize="characters"
                      style={[inputStyle, { flex: 1, minWidth: isDesktop ? 170 : 0 }]}
                    />
                    <Button
                      title="Entrar"
                      icon="enter-outline"
                      compact={!isDesktop}
                      onPress={entrarNaSalaComoJogador}
                      disabled={!inputMesa.trim()}
                    />
                  </View>
                  <Button
                    title="Criar Nova Sala (Mestre)"
                    icon="shield-half-outline"
                    variant="ghost"
                    compact={!isDesktop}
                    style={!isDesktop ? { width: '100%' } : undefined}
                    onPress={criarSalaComoMestre}
                  />
                </>
              )}
            </TutorialTarget>
          </View>

          <View style={[styles.divider, { backgroundColor: t.border }]} />

          {/* Papel na Sessao (exibido apenas apos criar ou entrar em uma sala) + Som + Rolagem Oculta */}
          <View style={isDesktop ? styles.controlsRowDesktop : styles.controlsColMobile}>
            {codigoMesa ? (
              <View style={[styles.roleRow, !isDesktop && { width: '100%' }]}>
                {visaoMestrePermitida ? (
                  <>
                    {(['jogador', 'mestre'] as const).map((p) => {
                      const ativo = papelEfetivo === p;
                      return (
                        <Pressable
                          key={p}
                          onPress={() => {
                            setPapelMesa(p);
                            if (p === 'jogador') setRolagemOculta(false);
                          }}
                          style={[
                            styles.rolePill,
                            !isDesktop && { flex: 1, justifyContent: 'center' },
                            {
                              borderColor: ativo ? t.primary : t.border,
                              backgroundColor: ativo ? t.primary : t.backgroundSelected,
                            },
                          ]}>
                          <Ionicons
                            name={p === 'mestre' ? 'shield-half' : 'person'}
                            size={14}
                            color={ativo ? t.onPrimary : t.text}
                          />
                          <Text
                            numberOfLines={1}
                            style={{ color: ativo ? t.onPrimary : t.text, fontWeight: '700', fontSize: 12.5, flexShrink: 1 }}>
                            {p === 'mestre'
                              ? isDesktop
                                ? 'Visão do Mestre'
                                : 'Mestre'
                              : isDesktop
                                ? 'Visão de Jogador'
                                : 'Jogador'}
                          </Text>
                        </Pressable>
                      );
                    })}
                    {souMestreDaSala && isDesktop ? (
                      <Pressable
                        onPress={() => void liberarCargoMestre()}
                        style={[styles.rolePill, { borderColor: t.border, backgroundColor: t.backgroundSelected }]}>
                        <Ionicons name="swap-horizontal-outline" size={14} color={t.textSecondary} />
                        <Text style={{ color: t.textSecondary, fontWeight: '700', fontSize: 12 }}>
                          Passar Mestre
                        </Text>
                      </Pressable>
                    ) : null}
                  </>
                ) : (
                  <>
                    <View
                      style={[
                        styles.rolePill,
                        !isDesktop && { flex: 1, justifyContent: 'center' },
                        { borderColor: t.primary, backgroundColor: t.primary },
                      ]}>
                      <Ionicons name="person" size={14} color={t.onPrimary} />
                      <Text numberOfLines={1} style={{ color: t.onPrimary, fontWeight: '700', fontSize: 12.5 }}>
                        Jogador
                      </Text>
                    </View>

                    {salaSemMestre ? (
                      <Pressable
                        onPress={() => void assumirMestreDaSala()}
                        style={[
                          styles.rolePill,
                          !isDesktop && { flex: 1, justifyContent: 'center' },
                          { borderColor: t.primary, backgroundColor: t.backgroundSelected },
                        ]}>
                        <Ionicons name="shield-half-outline" size={14} color={t.primary} />
                        <Text numberOfLines={1} style={{ color: t.primary, fontWeight: '700', fontSize: 12, flexShrink: 1 }}>
                          Assumir Mestre
                        </Text>
                      </Pressable>
                    ) : (
                      <View
                        style={[
                          styles.rolePill,
                          !isDesktop && { flex: 1.2, justifyContent: 'center' },
                          { borderColor: t.border, backgroundColor: t.backgroundSelected },
                        ]}>
                        <Ionicons name="lock-closed-outline" size={13} color={t.textSecondary} />
                        <Text numberOfLines={1} style={{ color: t.textSecondary, fontWeight: '700', fontSize: 12, flexShrink: 1 }}>
                          Mestre: {dadosMesa?.mestreNome || 'Definido'}
                        </Text>
                      </View>
                    )}
                  </>
                )}
              </View>
            ) : (
              <Txt style={{ color: t.textSecondary, fontSize: 12.5, flex: isDesktop ? 1 : undefined }}>
                Crie uma sala para assumir como Mestre ou digite um código para entrar como Jogador.
              </Txt>
            )}

            <View style={[styles.roleRow, !isDesktop && { width: '100%' }]}>
              <Pressable
                onPress={toggleEfeitos}
                style={[
                  styles.rolePill,
                  !isDesktop && { flex: 1, justifyContent: 'center' },
                  {
                    borderColor: efeitosAtivos ? t.primary : t.border,
                    backgroundColor: t.backgroundSelected,
                  },
                ]}>
                <Ionicons
                  name={efeitosAtivos ? 'volume-high-outline' : 'volume-mute-outline'}
                  size={15}
                  color={efeitosAtivos ? t.primary : t.textSecondary}
                />
                <Text
                  numberOfLines={1}
                  style={{ color: efeitosAtivos ? t.text : t.textSecondary, fontWeight: '700', fontSize: 12, flexShrink: 1 }}>
                  {efeitosAtivos ? 'Som/Vibração' : 'Mudo'}
                </Text>
              </Pressable>

              {papelEfetivo === 'mestre' ? (
                <Pressable
                  onPress={() => setRolagemOculta(!rolagemOculta)}
                  style={[
                    styles.rolePill,
                    !isDesktop && { flex: 1, justifyContent: 'center' },
                    {
                      borderColor: rolagemOculta ? t.primary : t.border,
                      backgroundColor: rolagemOculta ? t.primary : t.backgroundSelected,
                    },
                  ]}>
                  <Ionicons
                    name={rolagemOculta ? 'eye-off' : 'eye-outline'}
                    size={15}
                    color={rolagemOculta ? t.onPrimary : t.text}
                  />
                  <Text
                    numberOfLines={1}
                    style={{ color: rolagemOculta ? t.onPrimary : t.text, fontWeight: '700', fontSize: 12, flexShrink: 1 }}>
                    {rolagemOculta ? 'Oculta: ON' : 'Oculta: OFF'}
                  </Text>
                </Pressable>
              ) : null}

              {souMestreDaSala && !isDesktop ? (
                <Pressable
                  onPress={() => void liberarCargoMestre()}
                  style={[styles.rolePill, { borderColor: t.border, backgroundColor: t.backgroundSelected, paddingHorizontal: 10 }]}>
                  <Ionicons name="swap-horizontal-outline" size={15} color={t.textSecondary} />
                </Pressable>
              ) : null}
            </View>
          </View>

          {/* Seletor de Personagem Ativo do Jogador */}
          {papelEfetivo === 'jogador' && minhas.length > 0 ? (
            <View style={{ marginTop: 10, gap: 5 }}>
              <Label style={{ marginBottom: 0 }}>Personagem Ativo (recebe Loot e assina rolagens)</Label>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {minhas.map((f) => {
                  const sel = f.id === (fichaAtiva?.id ?? '');
                  return (
                    <Pressable
                      key={f.id}
                      onPress={() => setFichaAtivaMesaId(f.id)}
                      style={[
                        styles.charChip,
                        {
                          borderColor: sel ? t.primary : t.border,
                          backgroundColor: sel ? t.backgroundSelected : 'transparent',
                        },
                      ]}>
                      <Txt bold={sel} style={{ fontSize: 13, color: sel ? t.primary : t.text }}>
                        {f.titulo} (Nv {f.nivel})
                      </Txt>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          ) : null}

          {/* Barra Rapida de Dados (todos os 7 dados alinhados em 1 linha simetrica) */}
          <View style={{ marginTop: 10, gap: 6 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <Label style={{ marginBottom: 0 }}>Rolagem Rápida</Label>
              <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                {papelEfetivo === 'jogador' && fichaAtiva ? (
                  <Pressable
                    onPress={() =>
                      rolarD20('Iniciativa', iniciativa(fichaAtiva), 'normal', {
                        nomePersonagem: fichaAtiva.titulo,
                      })
                    }
                    style={[styles.miniActionPill, { backgroundColor: t.primary }]}>
                    <Ionicons name="flash" size={12} color={t.onPrimary} />
                    <Text style={{ color: t.onPrimary, fontWeight: '800', fontSize: 11.5 }}>
                      Iniciativa ({fmt(iniciativa(fichaAtiva))})
                    </Text>
                  </Pressable>
                ) : null}
                <Pressable
                  onPress={() => setBandejaAberta(true)}
                  style={[styles.miniActionPill, { borderColor: t.border, borderWidth: 1, backgroundColor: t.backgroundSelected }]}>
                  <Ionicons name="calculator-outline" size={12} color={t.primary} />
                  <Text style={{ color: t.text, fontWeight: '700', fontSize: 11.5 }}>Fórmula</Text>
                </Pressable>
              </View>
            </View>

            <View style={styles.quickDiceRow}>
              {DADOS_RAPIDOS.map((faces) => (
                <Pressable
                  key={faces}
                  onPress={() => {
                    if (faces === 20) {
                      rolarD20('Rolagem d20', 0, 'normal', {
                        nomePersonagem: papelEfetivo === 'mestre' ? 'Mestre' : fichaAtiva?.titulo,
                      });
                    } else {
                      rolarFormula(`Rolagem d${faces}`, `1d${faces}`);
                    }
                  }}
                  style={[styles.quickDie, { backgroundColor: t.backgroundSelected, borderColor: t.border }]}>
                  <Text style={{ color: t.text, fontFamily: Fonts.mono, fontWeight: '800', fontSize: 12 }}>
                    d{faces}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        </Card>

        {/* SUB-ABAS DA MESA */}
        <View style={[styles.subTabsBar, { backgroundColor: t.backgroundElement, borderColor: t.border }]}>
          {(
            [
              {
                id: 'combate' as const,
                label: isDesktop ? 'Combate e Feed' : 'Combate',
                icone: 'flash-outline' as const,
              },
              {
                id: 'mural' as const,
                label: isDesktop
                  ? `Mural de Pistas (${(dadosMesa?.pistas ?? []).filter((p) => papelEfetivo === 'mestre' || p.revelada).length})`
                  : 'Mural',
                icone: 'document-text-outline' as const,
              },
              {
                id: 'loot' as const,
                label: isDesktop
                  ? `Baú de Loot (${(dadosMesa?.loot ?? []).filter((l) => !l.coletadoPor).length})`
                  : 'Baú',
                icone: 'cube-outline' as const,
              },
              ...(visaoMestrePermitida
                ? [
                    {
                      id: 'escudo' as const,
                      label: isDesktop ? `Escudo (${todasFichasGrupo.length})` : 'Escudo',
                      icone: 'shield-half-outline' as const,
                    },
                  ]
                : []),
            ]
          ).map((ab) => {
            const ativo = abaEfetiva === ab.id;
            return (
              <Pressable
                key={ab.id}
                onPress={() => setAbaMesa(ab.id)}
                style={[styles.subTabBtn, ativo && { backgroundColor: t.primary }]}>
                {isDesktop ? (
                  <Ionicons name={ab.icone} size={14} color={ativo ? t.onPrimary : t.textSecondary} />
                ) : null}
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.82}
                  style={{
                    color: ativo ? t.onPrimary : t.textSecondary,
                    fontWeight: '700',
                    fontSize: isDesktop ? 12.5 : 12,
                    flexShrink: 1,
                  }}>
                  {ab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* ================= ABA 1: COMBATE & FEED ================= */}
        {abaEfetiva === 'combate' ? (
          <View style={isDesktop ? styles.cols2 : styles.mobileStack}>
            {/* Coluna Esquerda: Ordem de Iniciativa e Monstros */}
            <View style={isDesktop ? { flex: 1.25 } : undefined}>
              <Card>
                <SectionTitle
                  right={
                    codigoMesa && dadosMesa && papelEfetivo === 'mestre' ? (
                      <View style={{ flexDirection: 'row', gap: 6 }}>
                        <Pressable
                          onPress={() => void avancarTurnoMesa()}
                          style={[styles.smallBtn, { backgroundColor: t.primary }]}>
                          <Text style={{ color: t.onPrimary, fontSize: 11.5, fontWeight: '800' }}>Próximo Turno</Text>
                        </Pressable>
                        {dadosMesa.iniciativas.length > 0 ? (
                          <Pressable
                            onPress={() => void limparIniciativasMesa()}
                            style={[styles.smallBtn, { backgroundColor: t.backgroundSelected }]}>
                            <Text style={{ color: t.danger, fontSize: 11.5, fontWeight: '700' }}>Limpar</Text>
                          </Pressable>
                        ) : null}
                      </View>
                    ) : undefined
                  }>
                  Ordem de Iniciativa
                </SectionTitle>

                {!codigoMesa ? (
                  <Txt style={{ color: t.textSecondary, fontSize: 13.5 }}>
                    Conecte ou crie uma sala no topo para ativar a fila de combate sincronizada.
                  </Txt>
                ) : (dadosMesa?.iniciativas ?? []).length === 0 ? (
                  <Txt style={{ color: t.textSecondary, fontSize: 13.5 }}>
                    Nenhum combatente na fila ainda. Os jogadores entram automaticamente ao clicar em Iniciativa.
                  </Txt>
                ) : (
                  <View style={{ gap: 8 }}>
                    {(dadosMesa?.iniciativas ?? []).map((item, idx) => {
                      const ativo = idx === (dadosMesa?.turnoIdx ?? 0);
                      const saude = estadoSaudeMonstro(item.pvAtual, item.pvTotal);
                      const corSaude =
                        saude.nivel === 'derrotado'
                          ? t.textSecondary
                          : saude.nivel === 'critico'
                            ? t.danger
                            : saude.nivel === 'ferido'
                              ? '#38BDF8'
                              : t.success;

                      return (
                        <View
                          key={item.id}
                          style={[
                            styles.combatRow,
                            {
                              borderColor: ativo ? t.primary : t.border,
                              backgroundColor: ativo ? t.backgroundSelected : t.input,
                            },
                          ]}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                            <View style={[styles.iniValBox, { backgroundColor: t.backgroundElement, borderColor: t.border }]}>
                              <Txt mono bold style={{ color: ativo ? t.primary : t.text, fontSize: 15 }}>
                                {item.valor}
                              </Txt>
                            </View>

                            <View style={{ flex: 1 }}>
                              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                {ativo ? <Ionicons name="play" size={13} color={t.primary} /> : null}
                                <Txt bold style={{ fontSize: 15 }}>{item.nome}</Txt>
                                {item.ehMonstro ? (
                                  <View style={[styles.tagPill, { backgroundColor: 'rgba(244,63,94,0.15)' }]}>
                                    <Text style={{ color: t.danger, fontSize: 10.5, fontWeight: '800' }}>Criatura</Text>
                                  </View>
                                ) : null}
                              </View>

                              {/* PV Exato apenas para o Mestre; Estado Descritivo para Jogadores */}
                              {item.ehMonstro && item.pvTotal !== undefined ? (
                                papelEfetivo === 'mestre' ? (
                                  <Text style={{ color: corSaude, fontFamily: Fonts.mono, fontSize: 12, fontWeight: '700', marginTop: 2 }}>
                                    PV {item.pvAtual ?? item.pvTotal}/{item.pvTotal}
                                    {item.ca ? ` · CA ${item.ca}` : ''} ({saude.texto})
                                  </Text>
                                ) : (
                                  <Text style={{ color: corSaude, fontSize: 12, fontWeight: '700', marginTop: 2 }}>
                                    Estado: {saude.texto}
                                  </Text>
                                )
                              ) : null}
                            </View>

                            {papelEfetivo === 'mestre' ? (
                              <IconButton
                                name="close-circle-outline"
                                size={19}
                                color={t.textSecondary}
                                onPress={() => void removerIniciativaMesa(item.id)}
                              />
                            ) : null}
                          </View>

                          {/* Controles de PV do Monstro Exclusivos para o Mestre */}
                          {papelEfetivo === 'mestre' && item.ehMonstro && item.pvTotal !== undefined ? (
                            <View style={{ flexDirection: 'row', gap: 6, marginTop: 8 }}>
                              {[-5, -1, 1, 5].map((delta) => (
                                <Pressable
                                  key={delta}
                                  onPress={() => void alterarPvIniciativaMesa(item.id, delta)}
                                  style={[
                                    styles.hpStepBtn,
                                    {
                                      borderColor: delta < 0 ? t.danger : t.success,
                                      backgroundColor: t.backgroundElement,
                                    },
                                  ]}>
                                  <Text
                                    style={{
                                      color: delta < 0 ? t.danger : t.success,
                                      fontFamily: Fonts.mono,
                                      fontWeight: '800',
                                      fontSize: 12,
                                    }}>
                                    {delta > 0 ? `+${delta}` : delta}
                                  </Text>
                                </Pressable>
                              ))}
                            </View>
                          ) : null}
                        </View>
                      );
                    })}
                  </View>
                )}

                {/* Painel do Mestre para Adicionar Criatura Manual ou do Bestiario */}
                {codigoMesa && papelEfetivo === 'mestre' ? (
                  <View style={{ marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: t.border, gap: 8 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Label style={{ marginBottom: 0 }}>Adicionar Monstro / NPC</Label>
                      <Pressable onPress={() => setMostrarBestiario((v) => !v)}>
                        <Txt bold style={{ color: t.primary, fontSize: 12 }}>
                          {mostrarBestiario ? 'Fechar Bestiário' : '+ Puxar do Bestiário 5etools'}
                        </Txt>
                      </Pressable>
                    </View>

                    {mostrarBestiario ? (
                      <Selector<Monster5e>
                        label="Escolher Criatura (rola iniciativa automática)"
                        placeholder="Pesquisar monstro..."
                        items={monstros5e}
                        loading={!monstros5e}
                        value={null}
                        onChange={(m) => void adicionarMonstroBestiario(m)}
                        getKey={(m) => `${m.name}|${m.source}`}
                        getLabel={(m) => m.name}
                        getSub={(m) => {
                          const rm = resumoMonstro(m);
                          return `${m.source} · ND ${rm.cr} · PV ${rm.pv} · CA ${rm.ca}`;
                        }}
                      />
                    ) : null}

                    <View style={{ gap: 8 }}>
                      <TextInput
                        value={nomeMonstro}
                        onChangeText={setNomeMonstro}
                        placeholder="Nome da criatura (ex.: Chefe Goblin)"
                        placeholderTextColor={t.textSecondary}
                        style={inputStyle}
                      />
                      <View style={{ flexDirection: 'row', gap: 6 }}>
                        <TextInput
                          value={iniMonstro}
                          onChangeText={setIniMonstro}
                          keyboardType="numbers-and-punctuation"
                          placeholder="Inic"
                          placeholderTextColor={t.textSecondary}
                          style={[inputStyle, { flex: 1, minWidth: 0, textAlign: 'center', paddingHorizontal: 6 }]}
                        />
                        <TextInput
                          value={pvMonstro}
                          onChangeText={setPvMonstro}
                          keyboardType="numbers-and-punctuation"
                          placeholder="PV"
                          placeholderTextColor={t.textSecondary}
                          style={[inputStyle, { flex: 1, minWidth: 0, textAlign: 'center', paddingHorizontal: 6 }]}
                        />
                        <TextInput
                          value={caMonstro}
                          onChangeText={setCaMonstro}
                          keyboardType="numbers-and-punctuation"
                          placeholder="CA"
                          placeholderTextColor={t.textSecondary}
                          style={[inputStyle, { flex: 1, minWidth: 0, textAlign: 'center', paddingHorizontal: 6 }]}
                        />
                        <Button
                          title="+ Fila"
                          compact
                          disabled={!nomeMonstro.trim()}
                          onPress={() => {
                            const pvNum = parseInt(pvMonstro, 10);
                            const caNum = parseInt(caMonstro, 10);
                            void adicionarIniciativaManual(
                              nomeMonstro,
                              parseInt(iniMonstro, 10) || 10,
                              {
                                ehMonstro: true,
                                pvTotal: Number.isNaN(pvNum) ? undefined : pvNum,
                                ca: Number.isNaN(caNum) ? undefined : caNum,
                              },
                            );
                            setNomeMonstro('');
                          }}
                        />
                      </View>
                    </View>
                  </View>
                ) : null}
              </Card>
            </View>

            {/* Coluna Direita: Sussurros Secretos + Feed de Rolagens ao Vivo + Estatisticas */}
            <View style={isDesktop ? { flex: 1, gap: 12 } : { gap: 12 }}>
              <SussurrosCard
                ehMestre={papelEfetivo === 'mestre'}
                codigoMesa={codigoMesa}
                mestreNome={nomeMestreUsuario}
                sussurros={dadosMesa?.sussurros ?? []}
                fichasGrupo={todasFichasGrupo}
                minhasFichas={minhas}
                meuUid={user.uid}
                onEnviar={enviarSussurroMesa}
                onRemover={removerSussurroMesa}
              />

              <Card>
                <SectionTitle>Feed de Rolagens</SectionTitle>
                {codigoMesa && (dadosMesa?.rolagens ?? []).length > 0 ? (
                  <EstatisticasSessaoStrip rolagens={dadosMesa?.rolagens ?? []} />
                ) : null}
                {papelEfetivo === 'mestre' && historico.some((h) => h.oculta) ? (
                  <View style={{ marginBottom: 10, gap: 6 }}>
                    <Label style={{ color: t.primary, marginBottom: 0 }}>Suas Rolagens Ocultas (só você vê)</Label>
                    {historico
                      .filter((h) => h.oculta)
                      .slice(0, 3)
                      .map((h) => (
                        <View
                          key={h.id}
                          style={[styles.feedItem, { borderColor: t.primary, backgroundColor: t.backgroundSelected }]}>
                          <View style={{ flex: 1 }}>
                            <Txt bold style={{ fontSize: 13.5 }}>{h.titulo}</Txt>
                            <Text style={{ color: t.textSecondary, fontSize: 11.5 }}>{h.formula}</Text>
                          </View>
                          <Txt mono bold style={{ fontSize: 18, color: t.primary }}>{h.total}</Txt>
                        </View>
                      ))}
                  </View>
                ) : null}

                {!codigoMesa ? (
                  <Txt style={{ color: t.textSecondary, fontSize: 13.5 }}>
                    Entre em uma sala para acompanhar as rolagens de todos os jogadores em tempo real.
                  </Txt>
                ) : (dadosMesa?.rolagens ?? []).length === 0 ? (
                  <Txt style={{ color: t.textSecondary, fontSize: 13.5 }}>
                    Nenhuma rolagem pública registrada nesta sala ainda.
                  </Txt>
                ) : (
                  <View style={{ gap: 6 }}>
                    {(dadosMesa?.rolagens ?? []).map((r) => {
                      const cor =
                        r.critico === 'sucesso'
                          ? t.success
                          : r.critico === 'falha'
                            ? t.danger
                            : t.primary;
                      return (
                        <View
                          key={r.id}
                          style={[styles.feedItem, { borderColor: t.border, backgroundColor: t.input }]}>
                          <View style={{ flex: 1 }}>
                            <Txt bold style={{ fontSize: 14 }}>
                              {r.personagem} · {r.titulo}
                            </Txt>
                            <Text style={{ color: t.textSecondary, fontSize: 12 }}>
                              {r.formula}
                              {r.critico === 'sucesso' ? ' · 20 NATURAL!' : ''}
                              {r.critico === 'falha' ? ' · FALHA CRÍTICA!' : ''}
                            </Text>
                          </View>
                          <Txt mono bold style={{ fontSize: 19, color: cor }}>{r.total}</Txt>
                        </View>
                      );
                    })}
                  </View>
                )}
              </Card>
            </View>
          </View>
        ) : null}

        {/* ================= ABA MURAL DE PISTAS, NPCS E MISSOES ================= */}
        {abaEfetiva === 'mural' ? (
          <View style={isDesktop ? styles.cols2 : styles.mobileStack}>
            {papelEfetivo === 'mestre' ? (
              <View style={isDesktop ? { flex: 1 } : undefined}>
                <Card>
                  <SectionTitle>Nova Nota no Mural</SectionTitle>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                    {(
                      [
                        { id: 'pista' as const, label: 'Pista' },
                        { id: 'npc' as const, label: 'NPC' },
                        { id: 'missao' as const, label: 'Missão' },
                        { id: 'local' as const, label: 'Local' },
                      ]
                    ).map((c) => {
                      const ativo = catPista === c.id;
                      return (
                        <Pressable
                          key={c.id}
                          onPress={() => setCatPista(c.id)}
                          style={[
                            styles.rolePill,
                            {
                              flex: 1,
                              minWidth: '22%',
                              justifyContent: 'center',
                              paddingHorizontal: 8,
                              borderColor: ativo ? t.primary : t.border,
                              backgroundColor: ativo ? t.primary : t.backgroundSelected,
                            },
                          ]}>
                          <Text style={{ color: ativo ? t.onPrimary : t.text, fontWeight: '700', fontSize: 12 }}>
                            {c.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>

                  <View style={{ gap: 8 }}>
                    <TextInput
                      value={tituloPista}
                      onChangeText={setTituloPista}
                      placeholder="Título (ex.: Diário Rasgado, Barão Alaric...)"
                      placeholderTextColor={t.textSecondary}
                      style={inputStyle}
                    />
                    <TextInput
                      value={textoPista}
                      onChangeText={setTextoPista}
                      placeholder="Escreva a pista, descrição do NPC ou objetivo da missão..."
                      placeholderTextColor={t.textSecondary}
                      multiline
                      style={[inputStyle, { minHeight: 88, textAlignVertical: 'top' }]}
                    />
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      <Button
                        title="Salvar Oculta"
                        icon="eye-off-outline"
                        variant="ghost"
                        compact
                        style={{ flex: 1 }}
                        disabled={!codigoMesa || !tituloPista.trim()}
                        onPress={() => {
                          void adicionarPistaNaMesa({
                            titulo: tituloPista,
                            categoria: catPista,
                            texto: textoPista,
                            revelada: false,
                          });
                          setTituloPista('');
                          setTextoPista('');
                        }}
                      />
                      <Button
                        title="Revelar Agora"
                        icon="eye-outline"
                        compact
                        style={{ flex: 1 }}
                        disabled={!codigoMesa || !tituloPista.trim()}
                        onPress={() => {
                          void adicionarPistaNaMesa({
                            titulo: tituloPista,
                            categoria: catPista,
                            texto: textoPista,
                            revelada: true,
                          });
                          setTituloPista('');
                          setTextoPista('');
                        }}
                      />
                    </View>
                  </View>
                </Card>
              </View>
            ) : null}

            <View style={isDesktop ? { flex: 1.25 } : undefined}>
              <Card>
                <SectionTitle>Mural da Campanha</SectionTitle>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                  {(
                    [
                      { id: 'todas' as const, label: 'Todas' },
                      { id: 'pista' as const, label: 'Pistas' },
                      { id: 'npc' as const, label: 'NPCs' },
                      { id: 'missao' as const, label: 'Missões' },
                      { id: 'local' as const, label: 'Locais' },
                    ]
                  ).map((f) => {
                    const ativo = filtroMural === f.id;
                    return (
                      <Pressable
                        key={f.id}
                        onPress={() => setFiltroMural(f.id)}
                        style={[
                          styles.miniActionPill,
                          {
                            borderWidth: 1,
                            borderColor: ativo ? t.primary : t.border,
                            backgroundColor: ativo ? t.primary : t.backgroundSelected,
                          },
                        ]}>
                        <Text style={{ color: ativo ? t.onPrimary : t.text, fontSize: 11.5, fontWeight: '700' }}>
                          {f.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {!codigoMesa ? (
                  <Txt style={{ color: t.textSecondary }}>
                    Conecte uma sala para visualizar pistas, NPCs e objetivos revelados pelo Mestre.
                  </Txt>
                ) : (() => {
                    const visiveis = (dadosMesa?.pistas ?? []).filter(
                      (p) =>
                        (papelEfetivo === 'mestre' || p.revelada) &&
                        (filtroMural === 'todas' || p.categoria === filtroMural),
                    );
                    if (visiveis.length === 0) {
                      return (
                        <Txt style={{ color: t.textSecondary }}>
                          {papelEfetivo === 'mestre'
                            ? 'Nenhuma anotação criada no mural desta sala ainda.'
                            : 'O Mestre ainda não revelou pistas nesta categoria.'}
                        </Txt>
                      );
                    }
                    const rotuloCat: Record<CategoriaPista, string> = {
                      pista: 'PISTA',
                      npc: 'NPC',
                      missao: 'MISSÃO',
                      local: 'LOCAL',
                    };
                    return (
                      <View style={{ gap: 10 }}>
                        {visiveis.map((p) => (
                          <View
                            key={p.id}
                            style={[
                              styles.combatRow,
                              {
                                borderColor: p.revelada ? t.border : t.primary,
                                backgroundColor: p.revelada ? t.input : t.backgroundSelected,
                              },
                            ]}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                <View style={[styles.tagPill, { backgroundColor: t.backgroundElement }]}>
                                  <Text style={{ color: t.primary, fontSize: 10.5, fontWeight: '800' }}>
                                    {rotuloCat[p.categoria]}
                                  </Text>
                                </View>
                                {papelEfetivo === 'mestre' ? (
                                  <View
                                    style={[
                                      styles.tagPill,
                                      { backgroundColor: p.revelada ? 'rgba(16,185,129,0.16)' : 'rgba(129,140,248,0.18)' },
                                    ]}>
                                    <Text
                                      style={{
                                        color: p.revelada ? t.success : t.primary,
                                        fontSize: 10.5,
                                        fontWeight: '800',
                                      }}>
                                      {p.revelada ? 'Revelada ao Grupo' : 'Oculta (só Mestre)'}
                                    </Text>
                                  </View>
                                ) : null}
                              </View>

                              {papelEfetivo === 'mestre' ? (
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                  <Pressable
                                    onPress={() => void alternarRevelacaoPistaMesa(p.id)}
                                    style={[
                                      styles.miniActionPill,
                                      {
                                        backgroundColor: p.revelada ? t.backgroundElement : t.primary,
                                        borderWidth: 1,
                                        borderColor: p.revelada ? t.border : t.primary,
                                      },
                                    ]}>
                                    <Ionicons
                                      name={p.revelada ? 'eye-off-outline' : 'eye-outline'}
                                      size={13}
                                      color={p.revelada ? t.textSecondary : t.onPrimary}
                                    />
                                    <Text
                                      style={{
                                        color: p.revelada ? t.textSecondary : t.onPrimary,
                                        fontSize: 11,
                                        fontWeight: '800',
                                      }}>
                                      {p.revelada ? 'Ocultar' : 'Revelar'}
                                    </Text>
                                  </Pressable>
                                  <IconButton
                                    name="trash-outline"
                                    size={18}
                                    color={t.danger}
                                    onPress={() => void removerPistaMesa(p.id)}
                                  />
                                </View>
                              ) : null}
                            </View>

                            <Txt serif bold style={{ fontSize: 16, marginTop: 6 }}>
                              {p.titulo}
                            </Txt>
                            {p.texto ? (
                              <Txt style={{ fontSize: 13.5, lineHeight: 20, color: t.textSecondary, marginTop: 3 }}>
                                {p.texto}
                              </Txt>
                            ) : null}
                          </View>
                        ))}
                      </View>
                    );
                  })()}
              </Card>
            </View>
          </View>
        ) : null}

        {/* ================= ABA 2: BAU DE LOOT E RECOMPENSAS ================= */}
        {abaEfetiva === 'loot' ? (
          <View style={isDesktop ? styles.cols2 : styles.mobileStack}>
            {papelEfetivo === 'mestre' ? (
              <View style={isDesktop ? { flex: 1 } : undefined}>
                <Card>
                  <SectionTitle>Enviar Recompensa para a Sala</SectionTitle>
                  <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
                    {(['moeda', 'item'] as const).map((tp) => {
                      const ativo = tipoLoot === tp;
                      return (
                        <Pressable
                          key={tp}
                          onPress={() => setTipoLoot(tp)}
                          style={[
                            styles.rolePill,
                            {
                              flex: 1,
                              minWidth: 0,
                              justifyContent: 'center',
                              borderColor: ativo ? t.primary : t.border,
                              backgroundColor: ativo ? t.primary : t.backgroundSelected,
                            },
                          ]}>
                          <Text numberOfLines={1} style={{ color: ativo ? t.onPrimary : t.text, fontWeight: '700', fontSize: 12.5 }}>
                            {tp === 'moeda' ? 'Moedas' : 'Item / Equip.'}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>

                  {tipoLoot === 'moeda' ? (
                    <View style={{ gap: 10 }}>
                      <View style={{ flexDirection: 'row', gap: 6 }}>
                        <TextInput
                          value={qtdLoot}
                          onChangeText={setQtdLoot}
                          keyboardType="numbers-and-punctuation"
                          placeholder="Qtd"
                          placeholderTextColor={t.textSecondary}
                          style={[inputStyle, { flex: 1, minWidth: 0 }]}
                        />
                        {(['po', 'pp', 'pc'] as const).map((m) => (
                          <Pressable
                            key={m}
                            onPress={() => setMoedaLoot(m)}
                            style={[
                              styles.rolePill,
                              {
                                paddingHorizontal: 11,
                                borderColor: moedaLoot === m ? t.primary : t.border,
                                backgroundColor: moedaLoot === m ? t.primary : t.backgroundSelected,
                              },
                            ]}>
                            <Text style={{ color: moedaLoot === m ? t.onPrimary : t.text, fontWeight: '800', fontSize: 12.5 }}>
                              {m.toUpperCase()}
                            </Text>
                          </Pressable>
                        ))}
                      </View>
                      <Button
                        title="Jogar Moedas no Baú"
                        icon="add-circle-outline"
                        disabled={!codigoMesa || !(parseInt(qtdLoot, 10) > 0)}
                        onPress={() => {
                          const qtd = Math.max(1, parseInt(qtdLoot, 10) || 0);
                          void adicionarLootNaMesa({
                            nome: `${qtd} ${moedaLoot.toUpperCase()}`,
                            tipo: 'moeda',
                            quantidade: qtd,
                            moeda: moedaLoot,
                          });
                        }}
                      />
                    </View>
                  ) : (
                    <View style={{ gap: 8 }}>
                      <View style={{ flexDirection: 'row', gap: 8 }}>
                        <TextInput
                          value={nomeLoot}
                          onChangeText={setNomeLoot}
                          placeholder="Nome do item (ex.: Poção de Cura)"
                          placeholderTextColor={t.textSecondary}
                          style={[inputStyle, { flex: 1 }]}
                        />
                        <TextInput
                          value={qtdLoot}
                          onChangeText={setQtdLoot}
                          keyboardType="numbers-and-punctuation"
                          placeholder="Qtd"
                          placeholderTextColor={t.textSecondary}
                          style={[inputStyle, { width: 64, textAlign: 'center' }]}
                        />
                      </View>
                      <TextInput
                        value={descLoot}
                        onChangeText={setDescLoot}
                        placeholder="Descrição ou efeito (opcional)..."
                        placeholderTextColor={t.textSecondary}
                        multiline
                        style={[inputStyle, { minHeight: 70, textAlignVertical: 'top' }]}
                      />
                      <Button
                        title="Colocar Item no Baú"
                        icon="cube-outline"
                        disabled={!codigoMesa || !nomeLoot.trim()}
                        onPress={() => {
                          void adicionarLootNaMesa({
                            nome: nomeLoot.trim(),
                            tipo: 'item',
                            quantidade: Math.max(1, parseInt(qtdLoot, 10) || 1),
                            descricao: descLoot.trim() || undefined,
                          });
                          setNomeLoot('');
                          setDescLoot('');
                        }}
                      />
                    </View>
                  )}
                </Card>

                <DivisorTesouroCard
                  codigoMesa={codigoMesa}
                  numJogadoresPadrao={Math.max(1, compartilhadas.length || todasFichasGrupo.length || 4)}
                  onCriarLoteLoot={adicionarLoteLootMesa}
                  onAvisar={avisar}
                />
              </View>
            ) : null}

            <View style={{ flex: 1.2 }}>
              <Card>
                <SectionTitle
                  right={
                    papelEfetivo === 'mestre' && (dadosMesa?.loot ?? []).some((l) => l.coletadoPor) ? (
                      <Pressable onPress={() => void limparLootColetados()}>
                        <Txt bold style={{ color: t.primary, fontSize: 12 }}>Limpar coletados</Txt>
                      </Pressable>
                    ) : undefined
                  }>
                  Baú da Sala
                </SectionTitle>

                {!codigoMesa ? (
                  <Txt style={{ color: t.textSecondary }}>Conecte uma sala para ver e coletar recompensas.</Txt>
                ) : (dadosMesa?.loot ?? []).length === 0 ? (
                  <Txt style={{ color: t.textSecondary }}>O baú da sala está vazio no momento.</Txt>
                ) : (
                  <View style={{ gap: 8 }}>
                    {(dadosMesa?.loot ?? []).map((l) => (
                      <View
                        key={l.id}
                        style={[
                          styles.feedItem,
                          {
                            borderColor: l.coletadoPor ? t.border : t.primary,
                            backgroundColor: l.coletadoPor ? t.input : t.backgroundSelected,
                            opacity: l.coletadoPor ? 0.65 : 1,
                          },
                        ]}>
                        <Ionicons
                          name={l.tipo === 'moeda' ? 'sparkles' : 'cube'}
                          size={20}
                          color={l.coletadoPor ? t.textSecondary : t.primary}
                        />
                        <View style={{ flex: 1 }}>
                          <Txt bold style={{ fontSize: 15 }}>
                            {l.tipo === 'item' && l.quantidade > 1 ? `${l.quantidade}x ` : ''}
                            {l.nome}
                          </Txt>
                          {l.descricao ? (
                            <Text style={{ color: t.textSecondary, fontSize: 12 }}>{l.descricao}</Text>
                          ) : null}
                          {l.coletadoPor ? (
                            <Text style={{ color: t.success, fontSize: 11.5, fontWeight: '700', marginTop: 2 }}>
                              Coletado por {l.coletadoPor}
                            </Text>
                          ) : null}
                        </View>
                        {!l.coletadoPor ? (
                          <Button title="Coletar" onPress={() => void coletarLoot(l)} />
                        ) : null}
                      </View>
                    ))}
                  </View>
                )}
              </Card>
            </View>
          </View>
        ) : null}

        {/* ================= ABA 3: ESCUDO DO MESTRE ================= */}
        {abaEfetiva === 'escudo' && visaoMestrePermitida ? (
          <View style={{ gap: 12 }}>
            <SectionTitle>Visão em Tempo Real do Grupo ({todasFichasGrupo.length})</SectionTitle>
            {todasFichasGrupo.length === 0 ? (
              <Card>
                <Txt style={{ color: t.textSecondary }}>
                  Nenhuma ficha disponível. Crie um personagem ou peça para os jogadores compartilharem a ficha com o seu e-mail.
                </Txt>
              </Card>
            ) : (
              <View style={styles.dmGrid}>
                {todasFichasGrupo.map((f) => (
                  <EscudoGrupoCard key={f.id} ficha={f} />
                ))}
              </View>
            )}

            <View style={isDesktop ? styles.cols2 : styles.mobileStack}>
              <View style={isDesktop ? { flex: 1.15 } : undefined}>
                <CalculadoraEncontrosCard
                  fichasGrupo={compartilhadas.length > 0 ? compartilhadas : todasFichasGrupo}
                  codigoMesa={codigoMesa}
                  onLancarIniciativa={adicionarLoteIniciativaMesa}
                  onAvisar={avisar}
                />
              </View>
              <View style={isDesktop ? { flex: 1 } : undefined}>
                <GeradorImprovisoCard
                  codigoMesa={codigoMesa}
                  onSalvarNoMural={adicionarPistaNaMesa}
                  onAvisar={avisar}
                />
              </View>
            </View>
          </View>
        ) : null}
      </ScrollView>

      <DiceRollerOverlay hideFab />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  topRowDesktop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 18 },
  topColMobile: { gap: 12 },
  connectDesktop: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', alignItems: 'center' },
  connectMobile: { gap: 8, width: '100%' },
  connectRow: { flexDirection: 'row', gap: 8, alignItems: 'center', width: '100%' },
  controlsRowDesktop: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center', justifyContent: 'space-between' },
  controlsColMobile: { gap: 8, width: '100%' },
  roleRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  divider: { height: 1, marginVertical: 12 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9, fontSize: 14, minWidth: 0 },
  rolePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minWidth: 0,
  },
  miniActionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  charChip: {
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  quickDiceRow: {
    flexDirection: 'row',
    gap: 5,
    width: '100%',
  },
  quickDie: {
    flex: 1,
    minWidth: 0,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 2,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subTabsBar: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 16,
    padding: 4,
    gap: 4,
  },
  subTabBtn: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    paddingHorizontal: 8,
    borderRadius: 12,
  },
  cols2: { flexDirection: 'row', alignItems: 'flex-start', gap: 16 },
  mobileStack: { gap: 14 },
  smallBtn: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
  combatRow: { borderWidth: 1.5, borderRadius: 14, padding: 12 },
  iniValBox: {
    minWidth: 38,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  tagPill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  hpStepBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 5,
    alignItems: 'center',
  },
  feedItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  dmGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  dmCard: { width: '48%', flexGrow: 1, minWidth: 260, borderWidth: 1, borderRadius: 18, padding: 14 },
  dmHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dmBar: { height: 7, borderRadius: 4, overflow: 'hidden' },
  dmStatsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  dmStatBox: { flex: 1, minWidth: 44, borderWidth: 1, borderRadius: 10, paddingVertical: 5, alignItems: 'center' },
});
