import { AudioConfig, MusicMood, SfxType } from '../types/studio';
import { getAudioBlob } from './storage';

/**
 * Synthesizes crisp cinematic SFX cues directly into any BaseAudioContext (live or OfflineAudioContext).
 * Zero external MP3 dependencies, works 100% offline on Android phones.
 */
export function scheduleSfxCue(
  ctx: BaseAudioContext,
  destination: AudioNode,
  type: SfxType,
  startTime: number,
  volume: number
) {
  const safeStart = Math.max(0, startTime);
  const gain = ctx.createGain();
  gain.gain.value = Math.max(0, Math.min(1.5, volume));
  gain.connect(destination);

  if (type === 'thunder') {
    const bufferSize = Math.floor(ctx.sampleRate * 1.4);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.42));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(620, safeStart);
    filter.frequency.exponentialRampToValueAtTime(95, safeStart + 1.2);
    noise.connect(filter);
    filter.connect(gain);
    noise.start(safeStart);
  } else if (type === 'sword_slash') {
    const bufferSize = Math.floor(ctx.sampleRate * 0.35);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.8);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(3200, safeStart);
    filter.frequency.exponentialRampToValueAtTime(420, safeStart + 0.32);
    filter.Q.value = 3;
    noise.connect(filter);
    filter.connect(gain);
    noise.start(safeStart);
  } else if (type === 'level_up') {
    const freqs = [523.25, 659.25, 783.99, 1046.5];
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const eg = ctx.createGain();
      osc.type = 'triangle';
      const t0 = safeStart + idx * 0.085;
      osc.frequency.setValueAtTime(freq, t0);
      eg.gain.setValueAtTime(0.001, t0);
      eg.gain.exponentialRampToValueAtTime(0.32, t0 + 0.03);
      eg.gain.exponentialRampToValueAtTime(0.001, t0 + 0.65);
      osc.connect(eg);
      eg.connect(gain);
      osc.start(t0);
      osc.stop(t0 + 0.68);
    });
  } else if (type === 'portal_whoosh') {
    const osc = ctx.createOscillator();
    const eg = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, safeStart);
    osc.frequency.exponentialRampToValueAtTime(520, safeStart + 0.32);
    osc.frequency.exponentialRampToValueAtTime(90, safeStart + 0.9);
    eg.gain.setValueAtTime(0.001, safeStart);
    eg.gain.exponentialRampToValueAtTime(0.45, safeStart + 0.28);
    eg.gain.exponentialRampToValueAtTime(0.001, safeStart + 0.92);
    osc.connect(eg);
    eg.connect(gain);
    osc.start(safeStart);
    osc.stop(safeStart + 0.95);
  } else if (type === 'heartbeat') {
    [0, 0.22].forEach((offset) => {
      const osc = ctx.createOscillator();
      const eg = ctx.createGain();
      osc.type = 'sine';
      const t0 = safeStart + offset;
      osc.frequency.setValueAtTime(95, t0);
      osc.frequency.exponentialRampToValueAtTime(42, t0 + 0.16);
      eg.gain.setValueAtTime(0.001, t0);
      eg.gain.exponentialRampToValueAtTime(0.55, t0 + 0.02);
      eg.gain.exponentialRampToValueAtTime(0.001, t0 + 0.2);
      osc.connect(eg);
      eg.connect(gain);
      osc.start(t0);
      osc.stop(t0 + 0.22);
    });
  } else if (type === 'impact_boom') {
    const osc = ctx.createOscillator();
    const eg = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, safeStart);
    osc.frequency.exponentialRampToValueAtTime(34, safeStart + 0.55);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 260;
    eg.gain.setValueAtTime(0.65, safeStart);
    eg.gain.exponentialRampToValueAtTime(0.001, safeStart + 0.6);
    osc.connect(lp);
    lp.connect(eg);
    eg.connect(gain);
    osc.start(safeStart);
    osc.stop(safeStart + 0.62);
  } else if (type === 'footsteps') {
    [0, 0.26, 0.52, 0.78].forEach((offset) => {
      const bufferSize = Math.floor(ctx.sampleRate * 0.06);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 340;
      noise.connect(lp);
      lp.connect(gain);
      noise.start(safeStart + offset);
    });
  }
}

/**
 * Generates an atmospheric procedural cinematic soundtrack loop matching the chosen mood.
 */
export function scheduleProceduralMusic(
  ctx: BaseAudioContext,
  destination: AudioNode,
  mood: MusicMood,
  durationSec: number,
  volume: number
) {
  if (mood === 'none' || volume <= 0.001) return;

  const master = ctx.createGain();
  master.gain.value = Math.min(1, volume * 0.45);
  master.connect(destination);

  // Subtle fade in / out
  master.gain.setValueAtTime(0.001, 0);
  master.gain.linearRampToValueAtTime(Math.min(1, volume * 0.45), Math.min(1.2, durationSec * 0.2));
  if (durationSec > 1.5) {
    master.gain.setValueAtTime(Math.min(1, volume * 0.45), durationSec - 1.2);
    master.gain.linearRampToValueAtTime(0.001, durationSec);
  }

  const chords: Record<Exclude<MusicMood, 'none'>, number[][]> = {
    mystery_pulse: [
      [110, 130.81, 164.81],
      [87.31, 130.81, 174.61],
      [98.0, 123.47, 146.83],
      [82.41, 123.47, 164.81],
    ],
    epic_rise: [
      [146.83, 174.61, 220],
      [116.54, 174.61, 233.08],
      [130.81, 196.0, 261.63],
      [110, 164.81, 220],
    ],
    frost_ambient: [
      [196.0, 246.94, 293.66],
      [164.81, 246.94, 329.63],
      [146.83, 220, 293.66],
      [130.81, 196.0, 261.63],
    ],
    battle_drums: [
      [82.41, 123.47, 164.81],
      [82.41, 130.81, 164.81],
      [73.42, 110.0, 146.83],
      [98.0, 123.47, 146.83],
    ],
  };

  const seq = chords[mood];
  const barDur = mood === 'battle_drums' ? 2.0 : 3.5;

  let t = 0;
  let barIdx = 0;
  while (t < durationSec) {
    const chord = seq[barIdx % seq.length];
    const segDur = Math.min(barDur, durationSec - t);

    for (const freq of chord) {
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const eg = ctx.createGain();
      osc.type = mood === 'frost_ambient' ? 'sine' : 'sawtooth';
      osc.frequency.value = freq;
      lp.type = 'lowpass';
      lp.frequency.value = mood === 'frost_ambient' ? 950 : mood === 'epic_rise' ? 760 : 460;

      eg.gain.setValueAtTime(0.001, t);
      eg.gain.linearRampToValueAtTime(0.22, t + Math.min(0.45, segDur * 0.4));
      eg.gain.exponentialRampToValueAtTime(0.001, t + segDur + 0.25);

      osc.connect(lp);
      lp.connect(eg);
      eg.connect(master);
      osc.start(t);
      osc.stop(t + segDur + 0.3);
    }

    // Rhythmic pulse bass for mystery / battle moods
    if (mood === 'mystery_pulse' || mood === 'battle_drums') {
      const step = mood === 'battle_drums' ? 0.5 : 0.875;
      for (let st = t; st < t + segDur; st += step) {
        const kick = ctx.createOscillator();
        const kg = ctx.createGain();
        kick.type = 'sine';
        kick.frequency.setValueAtTime(mood === 'battle_drums' ? 120 : 88, st);
        kick.frequency.exponentialRampToValueAtTime(36, st + 0.22);
        kg.gain.setValueAtTime(mood === 'battle_drums' ? 0.55 : 0.32, st);
        kg.gain.exponentialRampToValueAtTime(0.001, st + 0.25);
        kick.connect(kg);
        kg.connect(master);
        kick.start(st);
        kick.stop(st + 0.27);
      }
    }

    t += barDur;
    barIdx++;
  }
}

export function previewSfx(type: SfxType, volume = 0.75) {
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;
  const ctx = new AudioCtx();
  scheduleSfxCue(ctx, ctx.destination, type, ctx.currentTime + 0.02, volume);
  setTimeout(() => ctx.close().catch(() => {}), 2200);
}

/**
 * Mixes narration audio blob + custom or procedural background music + all SFX cues
 * into a clean 48kHz stereo AudioBuffer using OfflineAudioContext for MP4 AAC muxing.
 */
export async function renderMixedAudioBuffer(
  audioCfg: AudioConfig,
  totalDurationSec: number,
  sampleRate = 48000
): Promise<AudioBuffer> {
  const duration = Math.max(1, totalDurationSec);
  const frameCount = Math.ceil(duration * sampleRate);
  const offline = new OfflineAudioContext(2, frameCount, sampleRate);

  // 1. Uploaded Narration Audio
  if (audioCfg.narrationFileId && audioCfg.narrationVolume > 0.001) {
    const blob = await getAudioBlob(audioCfg.narrationFileId);
    if (blob) {
      const arr = await blob.arrayBuffer();
      try {
        const decoded = await offline.decodeAudioData(arr);
        const src = offline.createBufferSource();
        src.buffer = decoded;
        const g = offline.createGain();
        g.gain.value = audioCfg.narrationVolume;
        src.connect(g);
        g.connect(offline.destination);
        src.start(Math.max(0, audioCfg.narrationOffset));
      } catch {
        // skip corrupted audio decode gracefully
      }
    }
  }

  // 2. Custom Music Upload OR Procedural Soundtrack
  if (audioCfg.customMusicFileId && audioCfg.musicVolume > 0.001) {
    const blob = await getAudioBlob(audioCfg.customMusicFileId);
    if (blob) {
      const arr = await blob.arrayBuffer();
      try {
        const decoded = await offline.decodeAudioData(arr);
        const src = offline.createBufferSource();
        src.buffer = decoded;
        src.loop = true;
        const g = offline.createGain();
        g.gain.value = audioCfg.musicVolume;
        src.connect(g);
        g.connect(offline.destination);
        src.start(0);
      } catch {
        scheduleProceduralMusic(offline, offline.destination, audioCfg.musicMood, duration, audioCfg.musicVolume);
      }
    }
  } else if (audioCfg.musicMood !== 'none' && audioCfg.musicVolume > 0.001) {
    scheduleProceduralMusic(offline, offline.destination, audioCfg.musicMood, duration, audioCfg.musicVolume);
  }

  // 3. SFX Cues
  if (audioCfg.sfxVolume > 0.001) {
    for (const cue of audioCfg.sfxCues) {
      if (cue.time >= 0 && cue.time < duration) {
        scheduleSfxCue(offline, offline.destination, cue.type, cue.time, cue.volume * audioCfg.sfxVolume);
      }
    }
  }

  return offline.startRendering();
}
