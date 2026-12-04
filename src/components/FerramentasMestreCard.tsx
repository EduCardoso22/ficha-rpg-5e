import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button, Card, IconButton, Label, SectionTitle, Txt } from '@/components/ficha-ui';
import { Selector } from '@/components/selector';
import { Fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { Monster5e, listarMonstros, resumoMonstro } from '@/services/5etools';
import { CategoriaPista, LootMesaItem, RolagemMesa, SussurroMesaItem } from '@/services/mesa';
import { Ficha } from '@/types/ficha';
import { modificador, uid } from '@/utils/calc';
import {
  MonstroEncontro,
  NDS_OPCOES,
  ResultadoGerador,
  calcularEncontro5e,
  dividirTesouro,
  gerarGanchoAleatorio,
  gerarNpcAleatorio,
  gerarTavernaAleatoria,
  xpPorNd,
} from '@/utils/geradoresMesa';

// ---------- 1. Calculadora de Encontros (DMG 5e) ----------

export function CalculadoraEncontrosCard({
  fichasGrupo,
  codigoMesa,
  onLancarIniciativa,
  onAvisar,
}: {
  fichasGrupo: Ficha[];
  codigoMesa: string | null;
  onLancarIniciativa: (
    itens: { nome: string; valor: number; ehMonstro?: boolean; pvTotal?: number; ca?: number }[],
  ) => Promise<void>;
  onAvisar: (titulo: string, msg: string) => void;
}) {
  const t = useTheme();
  const [qtdJogadores, setQtdJogadores] = useState(String(Math.max(1, fichasGrupo.length || 4)));
  const [nivelMedio, setNivelMedio] = useState(() => {
    if (fichasGrupo.length === 0) return '3';
    const soma = fichasGrupo.reduce((acc, f) => acc + (f.nivel || 1), 0);
    return String(Math.max(1, Math.round(soma / fichasGrupo.length)));
  });
  const [monstrosEncontro, setMonstrosEncontro] = useState<MonstroEncontro[]>([]);
  const [bestiario, setBestiario] = useState<Monster5e[] | null>(null);
  const [abrirBestiario, setAbrirBestiario] = useState(false);

  // Adicao manual rapida
  const [nomeManual, setNomeManual] = useState('');
  const [crManual, setCrManual] = useState('1');
  const [pvManual, setPvManual] = useState('22');
  const [caManual, setCaManual] = useState('13');

  useEffect(() => {
    if (abrirBestiario && !bestiario) {
      listarMonstros()
        .then(setBestiario)
        .catch(() => setBestiario([]));
    }
  }, [abrirBestiario, bestiario]);

  const niveisGrupo = useMemo(() => {
    const n = Math.max(1, Math.min(12, parseInt(qtdJogadores, 10) || 4));
    const nv = Math.max(1, Math.min(20, parseInt(nivelMedio, 10) || 1));
    return Array.from({ length: n }, () => nv);
  }, [qtdJogadores, nivelMedio]);

  const resultado = useMemo(
    () => calcularEncontro5e(niveisGrupo, monstrosEncontro),
    [niveisGrupo, monstrosEncontro],
  );

  const corDif =
    resultado.dificuldade === 'Mortal'
      ? t.danger
      : resultado.dificuldade === 'Difícil'
        ? '#818CF8'
        : resultado.dificuldade === 'Médio'
          ? '#38BDF8'
          : t.success;

  const adicionarDoBestiario = (m: Monster5e | null) => {
    if (!m) return;
    const rm = resumoMonstro(m);
    const modDes = modificador(m.dex ?? 10);
    setMonstrosEncontro((atual) => {
      const idx = atual.findIndex((x) => x.nome === m.name);
      if (idx >= 0) {
        return atual.map((x, i) => (i === idx ? { ...x, qtd: x.qtd + 1 } : x));
      }
      return [
        ...atual,
        {
          id: uid(),
          nome: m.name,
          cr: rm.cr || '1',
          pv: rm.pv || 15,
          ca: rm.ca || 12,
          modDes,
          qtd: 1,
        },
      ];
    });
    setAbrirBestiario(false);
  };

  const adicionarManual = () => {
    if (!nomeManual.trim()) return;
    setMonstrosEncontro((atual) => [
      ...atual,
      {
        id: uid(),
        nome: nomeManual.trim(),
        cr: crManual,
        pv: Math.max(1, parseInt(pvManual, 10) || 15),
        ca: Math.max(1, parseInt(caManual, 10) || 12),
        modDes: 1,
        qtd: 1,
      },
    ]);
    setNomeManual('');
  };

  const alterarQtd = (id: string, delta: number) => {
    setMonstrosEncontro((atual) =>
      atual
        .map((m) => (m.id === id ? { ...m, qtd: m.qtd + delta } : m))
        .filter((m) => m.qtd > 0),
    );
  };

  const lancarNaIniciativa = async () => {
    if (!codigoMesa) {
      onAvisar('Sala desconectada', 'Crie ou conecte uma sala primeiro.');
      return;
    }
    if (monstrosEncontro.length === 0) return;
    const lote: { nome: string; valor: number; ehMonstro: boolean; pvTotal: number; ca: number }[] = [];
    for (const m of monstrosEncontro) {
      for (let i = 1; i <= m.qtd; i++) {
        const rolagem = 1 + Math.floor(Math.random() * 20) + m.modDes;
        lote.push({
          nome: m.qtd > 1 ? `${m.nome} #${i}` : m.nome,
          valor: rolagem,
          ehMonstro: true,
          pvTotal: m.pv,
          ca: m.ca,
        });
      }
    }
    await onLancarIniciativa(lote);
    onAvisar('Encontro Lançado', `${lote.length} inimigo(s) adicionados na Ordem de Iniciativa com PV oculto!`);
  };

  const inputStyle = [styles.input, { borderColor: t.border, backgroundColor: t.input, color: t.text }];

  return (
    <Card>
      <SectionTitle
        right={
          fichasGrupo.length > 0 ? (
            <Pressable
              onPress={() => {
                setQtdJogadores(String(fichasGrupo.length));
                const media = Math.round(
                  fichasGrupo.reduce((acc, f) => acc + (f.nivel || 1), 0) / fichasGrupo.length,
                );
                setNivelMedio(String(Math.max(1, media)));
              }}>
              <Txt bold style={{ color: t.primary, fontSize: 11.5 }}>
                Puxar do Escudo
              </Txt>
            </Pressable>
          ) : undefined
        }>
        Calculadora de Encontros (XP e ND)
      </SectionTitle>

      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Label>Jogadores</Label>
          <TextInput
            value={qtdJogadores}
            onChangeText={setQtdJogadores}
            keyboardType="number-pad"
            style={inputStyle}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Label>Nível Médio</Label>
          <TextInput
            value={nivelMedio}
            onChangeText={setNivelMedio}
            keyboardType="number-pad"
            style={inputStyle}
          />
        </View>
        <View style={[styles.badgeBox, { borderColor: corDif, backgroundColor: t.backgroundSelected }]}>
          <Label style={{ marginBottom: 0, fontSize: 9.5 }}>DIFICULDADE</Label>
          <Text style={{ color: corDif, fontWeight: '900', fontSize: 15 }}>
            {resultado.dificuldade}
          </Text>
        </View>
      </View>

      <View style={[styles.summaryStrip, { borderColor: t.border, backgroundColor: t.input }]}>
        <Text style={{ color: t.textSecondary, fontSize: 12 }}>
          XP Bruto: <Text style={{ color: t.text, fontWeight: '700' }}>{resultado.xpBruto}</Text>
          {' · '}Ajustado (x{resultado.multiplicador}):{' '}
          <Text style={{ color: corDif, fontWeight: '800' }}>{resultado.xpAjustado} XP</Text>
        </Text>
        <Text style={{ color: t.textSecondary, fontSize: 11, marginTop: 2 }}>
          Limiares: Fácil {resultado.limiares.facil} · Médio {resultado.limiares.medio} · Difícil{' '}
          {resultado.limiares.dificil} · Mortal {resultado.limiares.mortal}
        </Text>
      </View>

      <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
        <Button
          title="Adicionar do Bestiário 5etools"
          icon="paw-outline"
          variant="ghost"
          compact
          style={{ flex: 1 }}
          onPress={() => setAbrirBestiario((v) => !v)}
        />
      </View>

      {abrirBestiario ? (
        <View style={{ marginTop: 8 }}>
          <Selector<Monster5e>
            label="Escolher monstro do Bestiário"
            placeholder="Buscar Goblin, Orc, Dragão..."
            items={bestiario}
            loading={!bestiario}
            value={null}
            onChange={adicionarDoBestiario}
            getKey={(m) => `${m.name}|${m.source}`}
            getLabel={(m) => `${m.name} (ND ${resumoMonstro(m).cr} · PV ${resumoMonstro(m).pv})`}
            getSub={(m) => {
              const rm = resumoMonstro(m);
              return `${m.source} · CA ${rm.ca} · ${xpPorNd(rm.cr)} XP`;
            }}
          />
        </View>
      ) : null}

      <View style={{ gap: 6, marginTop: 10 }}>
        <Label style={{ marginBottom: 0 }}>Ou adicionar monstro manual</Label>
        <View style={styles.row}>
          <TextInput
            value={nomeManual}
            onChangeText={setNomeManual}
            placeholder="Nome (ex.: Cultista)"
            placeholderTextColor={t.textSecondary}
            style={[inputStyle, { flex: 1.5 }]}
          />
          <TextInput
            value={pvManual}
            onChangeText={setPvManual}
            keyboardType="number-pad"
            placeholder="PV"
            placeholderTextColor={t.textSecondary}
            style={[inputStyle, { width: 54, textAlign: 'center' }]}
          />
          <TextInput
            value={caManual}
            onChangeText={setCaManual}
            keyboardType="number-pad"
            placeholder="CA"
            placeholderTextColor={t.textSecondary}
            style={[inputStyle, { width: 50, textAlign: 'center' }]}
          />
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5, alignItems: 'center' }}>
          <Label style={{ marginBottom: 0, marginRight: 2 }}>ND:</Label>
          {NDS_OPCOES.slice(0, 11).map((nd) => {
            const ativo = crManual === nd;
            return (
              <Pressable
                key={nd}
                onPress={() => setCrManual(nd)}
                style={[
                  styles.ndChip,
                  {
                    borderColor: ativo ? t.primary : t.border,
                    backgroundColor: ativo ? t.primary : t.backgroundSelected,
                  },
                ]}>
                <Text style={{ color: ativo ? t.onPrimary : t.text, fontSize: 11, fontWeight: '700' }}>
                  {nd}
                </Text>
              </Pressable>
            );
          })}
          <Button
            title="+ Incluir"
            compact
            variant="ghost"
            disabled={!nomeManual.trim()}
            onPress={adicionarManual}
          />
        </View>
      </View>

      {monstrosEncontro.length > 0 ? (
        <View style={{ gap: 6, marginTop: 12 }}>
          {monstrosEncontro.map((m) => (
            <View key={m.id} style={[styles.itemRow, { borderColor: t.border, backgroundColor: t.input }]}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Txt bold style={{ fontSize: 14 }}>
                  {m.qtd}x {m.nome}
                </Txt>
                <Text style={{ color: t.textSecondary, fontSize: 11.5 }}>
                  ND {m.cr} ({xpPorNd(m.cr)} XP) · PV {m.pv} · CA {m.ca}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Pressable
                  onPress={() => alterarQtd(m.id, -1)}
                  style={[styles.qtyBtn, { borderColor: t.border, backgroundColor: t.backgroundElement }]}>
                  <Text style={{ color: t.text, fontWeight: '800' }}>-</Text>
                </Pressable>
                <Txt mono bold>{m.qtd}</Txt>
                <Pressable
                  onPress={() => alterarQtd(m.id, 1)}
                  style={[styles.qtyBtn, { borderColor: t.border, backgroundColor: t.backgroundElement }]}>
                  <Text style={{ color: t.text, fontWeight: '800' }}>+</Text>
                </Pressable>
              </View>
            </View>
          ))}

          <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
            <Button
              title="Limpar"
              variant="ghost"
              compact
              onPress={() => setMonstrosEncontro([])}
            />
            <Button
              title="Lançar Encontro na Iniciativa"
              icon="flash-outline"
              compact
              style={{ flex: 1 }}
              onPress={() => void lancarNaIniciativa()}
            />
          </View>
        </View>
      ) : null}
    </Card>
  );
}

// ---------- 2. Gerador 100% Offline de NPCs, Tavernas e Ganchos ----------

export function GeradorImprovisoCard({
  codigoMesa,
  onSalvarNoMural,
  onAvisar,
}: {
  codigoMesa: string | null;
  onSalvarNoMural: (nova: { titulo: string; categoria: CategoriaPista; texto: string; revelada: boolean }) => Promise<void>;
  onAvisar: (titulo: string, msg: string) => void;
}) {
  const t = useTheme();
  const [gerado, setGerado] = useState<ResultadoGerador | null>(null);

  return (
    <Card>
      <SectionTitle>Gerador Rápido do Mestre (Offline)</SectionTitle>
      <Txt style={{ color: t.textSecondary, fontSize: 13, marginBottom: 10 }}>
        Improvise NPCs, tavernas e ganchos de aventura em 1 toque e salve direto no Mural da Campanha.
      </Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        <Button
          title="Gerar NPC"
          icon="person-add-outline"
          variant="ghost"
          compact
          style={{ flex: 1, minWidth: 96 }}
          onPress={() => setGerado(gerarNpcAleatorio())}
        />
        <Button
          title="Taverna"
          icon="beer-outline"
          variant="ghost"
          compact
          style={{ flex: 1, minWidth: 96 }}
          onPress={() => setGerado(gerarTavernaAleatoria())}
        />
        <Button
          title="Gancho"
          icon="compass-outline"
          variant="ghost"
          compact
          style={{ flex: 1, minWidth: 96 }}
          onPress={() => setGerado(gerarGanchoAleatorio())}
        />
      </View>

      {gerado ? (
        <View style={[styles.genBox, { borderColor: t.primary, backgroundColor: t.backgroundSelected }]}>
          <Txt serif bold style={{ fontSize: 16 }}>
            {gerado.titulo}
          </Txt>
          <Txt style={{ fontSize: 13.5, lineHeight: 20, color: t.textSecondary, marginTop: 4 }}>
            {gerado.texto}
          </Txt>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
            <Button
              title="Salvar no Mural (Oculto)"
              icon="bookmark-outline"
              compact
              style={{ flex: 1 }}
              disabled={!codigoMesa}
              onPress={async () => {
                await onSalvarNoMural({
                  titulo: gerado.titulo,
                  categoria: gerado.categoria,
                  texto: gerado.texto,
                  revelada: false,
                });
                onAvisar('Salvo no Mural', `"${gerado.titulo}" foi adicionado ao Mural como oculto para o Mestre.`);
              }}
            />
          </View>
        </View>
      ) : null}
    </Card>
  );
}

// ---------- 3. Sussurros Secretos (Mestre <-> 1 Jogador) ----------

export function SussurrosCard({
  ehMestre,
  codigoMesa,
  mestreNome,
  sussurros,
  fichasGrupo,
  minhasFichas,
  meuUid,
  onEnviar,
  onRemover,
}: {
  ehMestre: boolean;
  codigoMesa: string | null;
  mestreNome: string;
  sussurros: SussurroMesaItem[];
  fichasGrupo: Ficha[];
  minhasFichas: Ficha[];
  meuUid: string;
  onEnviar: (novo: Omit<SussurroMesaItem, 'id' | 'criadoEm'>) => Promise<void>;
  onRemover: (id: string) => Promise<void>;
}) {
  const t = useTheme();
  const [paraNome, setParaNome] = useState('');
  const [paraUid, setParaUid] = useState<string | undefined>(undefined);
  const [texto, setTexto] = useState('');

  const meusNomes = useMemo(
    () => new Set(minhasFichas.map((f) => (f.titulo || '').trim().toLowerCase()).filter(Boolean)),
    [minhasFichas],
  );

  const visiveis = useMemo(() => {
    if (ehMestre) return sussurros;
    return sussurros.filter(
      (s) =>
        (s.paraUid && s.paraUid === meuUid) ||
        meusNomes.has(s.paraNome.trim().toLowerCase()),
    );
  }, [ehMestre, sussurros, meuUid, meusNomes]);

  if (!codigoMesa) return null;
  if (!ehMestre && visiveis.length === 0) return null;

  const inputStyle = [styles.input, { borderColor: t.border, backgroundColor: t.input, color: t.text }];

  return (
    <Card accent>
      <SectionTitle>
        {ehMestre ? 'Sussurro Secreto para 1 Jogador' : 'Sussurros do Mestre para Você'}
      </SectionTitle>

      {ehMestre ? (
        <View style={{ gap: 8, marginBottom: visiveis.length > 0 ? 12 : 0 }}>
          {fichasGrupo.length > 0 ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {fichasGrupo.map((f) => {
                const ativo = paraNome.toLowerCase() === (f.titulo || '').toLowerCase();
                return (
                  <Pressable
                    key={f.id}
                    onPress={() => {
                      setParaNome(f.titulo);
                      setParaUid(f.ownerId);
                    }}
                    style={[
                      styles.ndChip,
                      {
                        paddingHorizontal: 10,
                        paddingVertical: 5,
                        borderColor: ativo ? t.primary : t.border,
                        backgroundColor: ativo ? t.primary : t.backgroundSelected,
                      },
                    ]}>
                    <Text style={{ color: ativo ? t.onPrimary : t.text, fontSize: 12, fontWeight: '700' }}>
                      {f.titulo}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}

          <TextInput
            value={paraNome}
            onChangeText={(v) => {
              setParaNome(v);
              setParaUid(undefined);
            }}
            placeholder="Nome do personagem destinatário..."
            placeholderTextColor={t.textSecondary}
            style={inputStyle}
          />
          <TextInput
            value={texto}
            onChangeText={setTexto}
            placeholder="Mensagem secreta (ex.: Só você percebeu a armadilha na porta)..."
            placeholderTextColor={t.textSecondary}
            multiline
            style={[inputStyle, { minHeight: 62, textAlignVertical: 'top' }]}
          />
          <Button
            title="Enviar Sussurro Secreto"
            icon="lock-closed-outline"
            compact
            disabled={!paraNome.trim() || !texto.trim()}
            onPress={() => {
              void onEnviar({
                paraNome: paraNome.trim(),
                ...(paraUid ? { paraUid } : {}),
                remetenteNome: mestreNome,
                texto: texto.trim(),
              });
              setTexto('');
            }}
          />
        </View>
      ) : null}

      {visiveis.length > 0 ? (
        <View style={{ gap: 8 }}>
          {visiveis.map((s) => (
            <View
              key={s.id}
              style={[styles.itemRow, { borderColor: t.primary, backgroundColor: t.backgroundSelected }]}>
              <Ionicons name="eye-off-outline" size={18} color={t.primary} />
              <View style={{ flex: 1 }}>
                <Label style={{ color: t.primary, marginBottom: 2 }}>
                  {ehMestre ? `Para ${s.paraNome}` : `Sussurro de ${s.remetenteNome}`}
                </Label>
                <Txt style={{ fontSize: 13.5, lineHeight: 19 }}>{s.texto}</Txt>
              </View>
              {ehMestre ? (
                <IconButton name="trash-outline" size={18} color={t.danger} onPress={() => void onRemover(s.id)} />
              ) : null}
            </View>
          ))}
        </View>
      ) : null}
    </Card>
  );
}

// ---------- 4. Divisor de Tesouro Automático (Baú de Loot) ----------

export function DivisorTesouroCard({
  codigoMesa,
  numJogadoresPadrao,
  onCriarLoteLoot,
  onAvisar,
}: {
  codigoMesa: string | null;
  numJogadoresPadrao: number;
  onCriarLoteLoot: (novos: Omit<LootMesaItem, 'id' | 'criadoEm'>[]) => Promise<void>;
  onAvisar: (titulo: string, msg: string) => void;
}) {
  const t = useTheme();
  const [po, setPo] = useState('200');
  const [pp, setPp] = useState('0');
  const [pc, setPc] = useState('0');
  const [jogadores, setJogadores] = useState(String(Math.max(1, numJogadoresPadrao || 4)));

  const div = useMemo(
    () =>
      dividirTesouro(
        parseInt(po, 10) || 0,
        parseInt(pp, 10) || 0,
        parseInt(pc, 10) || 0,
        parseInt(jogadores, 10) || 1,
      ),
    [po, pp, pc, jogadores],
  );

  const inputStyle = [styles.input, { borderColor: t.border, backgroundColor: t.input, color: t.text }];

  const enviarPacotes = async () => {
    if (!codigoMesa || div.totalPc <= 0) return;
    const n = Math.max(1, Math.min(12, parseInt(jogadores, 10) || 1));
    const lotes: Omit<LootMesaItem, 'id' | 'criadoEm'>[] = [];
    for (let i = 1; i <= n; i++) {
      if (div.poCada > 0) {
        lotes.push({
          nome: `${div.poCada} PO (Cota #${i})`,
          tipo: 'moeda',
          quantidade: div.poCada,
          moeda: 'po',
        });
      }
      if (div.ppCada > 0) {
        lotes.push({
          nome: `${div.ppCada} PP (Cota #${i})`,
          tipo: 'moeda',
          quantidade: div.ppCada,
          moeda: 'pp',
        });
      }
      if (div.pcCada > 0) {
        lotes.push({
          nome: `${div.pcCada} PC (Cota #${i})`,
          tipo: 'moeda',
          quantidade: div.pcCada,
          moeda: 'pc',
        });
      }
    }
    if (lotes.length === 0) return;
    await onCriarLoteLoot(lotes);
    onAvisar('Tesouro Dividido', `${lotes.length} pacote(s) de moedas adicionados no Baú da Sala!`);
  };

  return (
    <Card>
      <SectionTitle>Divisor de Tesouro Automático</SectionTitle>
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Label>PO</Label>
          <TextInput value={po} onChangeText={setPo} keyboardType="number-pad" style={inputStyle} />
        </View>
        <View style={{ flex: 1 }}>
          <Label>PP</Label>
          <TextInput value={pp} onChangeText={setPp} keyboardType="number-pad" style={inputStyle} />
        </View>
        <View style={{ flex: 1 }}>
          <Label>PC</Label>
          <TextInput value={pc} onChangeText={setPc} keyboardType="number-pad" style={inputStyle} />
        </View>
        <View style={{ flex: 1 }}>
          <Label>Jogadores</Label>
          <TextInput value={jogadores} onChangeText={setJogadores} keyboardType="number-pad" style={inputStyle} />
        </View>
      </View>

      <View style={[styles.summaryStrip, { borderColor: t.border, backgroundColor: t.input }]}>
        <Text style={{ color: t.text, fontSize: 13, fontWeight: '700' }}>
          Cada jogador recebe:{' '}
          <Text style={{ color: t.primary, fontFamily: Fonts.mono }}>
            {div.poCada} PO · {div.ppCada} PP · {div.pcCada} PC
          </Text>
        </Text>
        {div.restoPc > 0 ? (
          <Text style={{ color: t.textSecondary, fontSize: 11.5, marginTop: 2 }}>
            Sobra indivisível: {div.restoPc} PC
          </Text>
        ) : null}
      </View>

      <Button
        title="Criar Pacotes no Baú da Sala"
        icon="sparkles-outline"
        variant="ghost"
        compact
        style={{ marginTop: 10 }}
        disabled={!codigoMesa || div.totalPc <= 0}
        onPress={() => void enviarPacotes()}
      />
    </Card>
  );
}

// ---------- 5. Estatísticas de Dados da Sessão ----------

export function EstatisticasSessaoStrip({ rolagens }: { rolagens: RolagemMesa[] }) {
  const t = useTheme();

  const stats = useMemo(() => {
    if (rolagens.length === 0) return null;
    const critPorPessoa = new Map<string, number>();
    const falhaPorPessoa = new Map<string, number>();
    let soma = 0;
    let maior = rolagens[0];

    for (const r of rolagens) {
      soma += r.total;
      if (r.total > maior.total) maior = r;
      if (r.critico === 'sucesso') {
        critPorPessoa.set(r.personagem, (critPorPessoa.get(r.personagem) ?? 0) + 1);
      } else if (r.critico === 'falha') {
        falhaPorPessoa.set(r.personagem, (falhaPorPessoa.get(r.personagem) ?? 0) + 1);
      }
    }

    const topCrit = [...critPorPessoa.entries()].sort((a, b) => b[1] - a[1])[0];
    const topFalha = [...falhaPorPessoa.entries()].sort((a, b) => b[1] - a[1])[0];

    return {
      total: rolagens.length,
      media: Math.round((soma / rolagens.length) * 10) / 10,
      maior,
      topCrit,
      topFalha,
    };
  }, [rolagens]);

  if (!stats) return null;

  return (
    <View style={[styles.statsCard, { borderColor: t.border, backgroundColor: t.backgroundSelected }]}>
      <Label style={{ color: t.primary, marginBottom: 6 }}>Estatísticas da Sessão</Label>
      <View style={styles.statsRow}>
        <View style={styles.statCell}>
          <Txt mono bold style={{ fontSize: 16 }}>{stats.total}</Txt>
          <Text style={{ color: t.textSecondary, fontSize: 10.5 }}>Rolagens</Text>
        </View>
        <View style={styles.statCell}>
          <Txt mono bold style={{ fontSize: 16 }}>{stats.media}</Txt>
          <Text style={{ color: t.textSecondary, fontSize: 10.5 }}>Média</Text>
        </View>
        <View style={styles.statCell}>
          <Txt mono bold style={{ fontSize: 16, color: t.primary }}>{stats.maior.total}</Txt>
          <Text numberOfLines={1} style={{ color: t.textSecondary, fontSize: 10.5 }}>
            Maior ({stats.maior.personagem})
          </Text>
        </View>
      </View>
      {stats.topCrit || stats.topFalha ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
          {stats.topCrit ? (
            <Text style={{ color: t.success, fontSize: 11.5, fontWeight: '700' }}>
              20 Nat: {stats.topCrit[0]} ({stats.topCrit[1]}x)
            </Text>
          ) : null}
          {stats.topFalha ? (
            <Text style={{ color: t.danger, fontSize: 11.5, fontWeight: '700' }}>
              1 Nat: {stats.topFalha[0]} ({stats.topFalha[1]}x)
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8, alignItems: 'flex-end' },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
    minWidth: 0,
  },
  badgeBox: {
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryStrip: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginTop: 10,
  },
  ndChip: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 4,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  qtyBtn: {
    width: 26,
    height: 26,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  genBox: {
    borderWidth: 1.5,
    borderRadius: 12,
    padding: 12,
    marginTop: 10,
  },
  statsCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    marginBottom: 10,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  statCell: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
  },
});
