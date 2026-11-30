import { Platform, Vibration } from 'react-native';

let audioCtx: AudioContext | null = null;

function getWebAudio(): AudioContext | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function tocarNotaWeb(
  ctx: AudioContext,
  freq: number,
  inicio: number,
  duracao: number,
  tipo: OscillatorType = 'triangle',
  volume = 0.14,
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = tipo;
  osc.frequency.setValueAtTime(freq, inicio);

  gain.gain.setValueAtTime(0.001, inicio);
  gain.gain.exponentialRampToValueAtTime(volume, inicio + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, inicio + duracao);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(inicio);
  osc.stop(inicio + duracao + 0.01);
}

/**
 * Executa feedback sonoro (Web Audio sintetizado) e tatil (vibracao nativa no celular)
 * diferenciando rolagem normal, 20 Natural e Falha Critica (1).
 */
export function dispararEfeitoDado(critico: 'sucesso' | 'falha' | null, ativo: boolean) {
  if (!ativo) return;

  // Vibracao tatil no Android/iOS (API nativa do React Native, 100% compativel com OTA)
  if (Platform.OS !== 'web') {
    try {
      if (critico === 'sucesso') {
        Vibration.vibrate([0, 45, 55, 95]);
      } else if (critico === 'falha') {
        Vibration.vibrate([0, 130, 60, 130]);
      } else {
        Vibration.vibrate(25);
      }
    } catch {
      // Ignora caso o aparelho nao suporte vibracao
    }
  }

  // Som sintetizado de dados + fanfarra de critico no navegador
  const ctx = getWebAudio();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    // Estalos rapidos simulando o dado quicando na mesa
    tocarNotaWeb(ctx, 320, now, 0.045, 'triangle', 0.12);
    tocarNotaWeb(ctx, 410, now + 0.055, 0.045, 'triangle', 0.11);
    tocarNotaWeb(ctx, 360, now + 0.11, 0.05, 'triangle', 0.13);

    if (critico === 'sucesso') {
      // Acorde luminoso de 20 Natural
      tocarNotaWeb(ctx, 523.25, now + 0.16, 0.18, 'sine', 0.16);
      tocarNotaWeb(ctx, 659.25, now + 0.23, 0.2, 'sine', 0.16);
      tocarNotaWeb(ctx, 783.99, now + 0.3, 0.24, 'sine', 0.16);
      tocarNotaWeb(ctx, 1046.5, now + 0.38, 0.38, 'triangle', 0.18);
    } else if (critico === 'falha') {
      // Queda grave de 1 Natural
      tocarNotaWeb(ctx, 220, now + 0.16, 0.22, 'sawtooth', 0.09);
      tocarNotaWeb(ctx, 146.83, now + 0.32, 0.36, 'sawtooth', 0.11);
    } else {
      tocarNotaWeb(ctx, 493.88, now + 0.16, 0.12, 'sine', 0.11);
    }
  } catch {
    // Ignora caso o navegador bloqueie autoplay antes do primeiro clique
  }
}
