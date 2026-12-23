import {
  BodyType,
  CameraPreset,
  CharacterAnimation,
  CharacterConfig,
  ChestBadgeType,
  CityId,
  EnemyType,
  FacePreset,
  FacialExpression,
  HairStyle,
  HeadgearType,
  LocationMode,
  OutfitPattern,
  OutfitStyle,
  SceneItem,
  SceneTransition,
  StudioLanguage,
  StudioProject,
  TimeOfDay,
  VfxType,
  WeatherType,
} from '../types/studio';
import {
  createSubtitleLinesFromScenes,
  DEFAULT_CHARACTER,
  normalizeCharacter,
} from '../data/presets';
import { saveAudioBlob } from './storage';

export interface AiServiceErrorPayload {
  error: string;
  code?: string;
  hintUz?: string;
  hintEn?: string;
}

export class AiServiceError extends Error {
  code?: string;
  hintUz?: string;
  hintEn?: string;

  constructor(payload: AiServiceErrorPayload) {
    super(payload.error || 'AI xizmatida xatolik yuz berdi.');
    this.name = 'AiServiceError';
    this.code = payload.code;
    this.hintUz = payload.hintUz;
    this.hintEn = payload.hintEn;
  }
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({ error: 'Serverdan notoʻgʻri javob keldi.' }));
  if (!res.ok) {
    throw new AiServiceError(data as AiServiceErrorPayload);
  }
  return data as T;
}

export async function checkAiHealth(): Promise<{ ok: boolean; hasGeminiKey: boolean }> {
  try {
    const res = await fetch('/api/health');
    if (!res.ok) return { ok: false, hasGeminiKey: false };
    return (await res.json()) as { ok: boolean; hasGeminiKey: boolean };
  } catch {
    return { ok: false, hasGeminiKey: false };
  }
}

interface RawAiCast {
  role?: 'hero' | 'ally' | 'antagonist' | 'elder' | 'authority';
  name: string;
  skinColor: string;
  jacketColor: string;
  shirtColor: string;
  pantsColor: string;
  shoeColor: string;
  hairColor: string;
  accentColor: string;
  hairStyle: HairStyle;
  bodyType: BodyType;
  outfitStyle: OutfitStyle;
  outfitPattern: OutfitPattern;
  headgear: HeadgearType;
  chestBadge: ChestBadgeType;
  facePreset: FacePreset;
  expression: FacialExpression;
}

interface RawAiScene {
  title: string;
  narrationText: string;
  whyHappens: string;
  heroReaction: string;
  duration: number;
  cityId: CityId;
  locationMode: LocationMode;
  timeOfDay: TimeOfDay;
  weather: WeatherType;
  cameraPreset: CameraPreset;
  animation: CharacterAnimation;
  expression: FacialExpression;
  enemyType: EnemyType;
  vfxEffect: VfxType;
  transition: SceneTransition;
  showLevelBanner: boolean;
  levelBannerText: string;
  hudPriceOrTag: string;
  npcPanic: boolean;
  castOnStage: number;
}

interface RawAiFilmPlan {
  title: string;
  cityTheme: CityId;
  story: {
    cityLaw: string;
    mysteryHook: string;
    twistNote: string;
    endingHook: string;
    episodeNumber: number;
  };
  cast: RawAiCast[];
  scenes: RawAiScene[];
}

export async function generateFullFilmPlan(params: {
  idea: string;
  cityId: CityId;
  durationSec: number;
  visualStyle: string;
  lang: StudioLanguage;
}): Promise<StudioProject> {
  const res = await postJson<{ ok: boolean; plan: RawAiFilmPlan }>('/api/ai/plan-film', params);
  const plan = res.plan;
  const now = new Date().toISOString();

  const roster: CharacterConfig[] = (plan.cast || []).map((c, idx) =>
    normalizeCharacter({
      ...DEFAULT_CHARACTER,
      id: idx === 0 ? 'hero-main' : `cast-ai-${idx}`,
      role: c.role || (idx === 0 ? 'hero' : 'ally'),
      name: c.name || (idx === 0 ? 'Kamron' : `Qahramon ${idx + 1}`),
      skinColor: c.skinColor || '#f3c59e',
      jacketColor: c.jacketColor || '#2563eb',
      shirtColor: c.shirtColor || '#f8fafc',
      pantsColor: c.pantsColor || '#1e293b',
      shoeColor: c.shoeColor || '#f59e0b',
      hairColor: c.hairColor || '#1c1917',
      accentColor: c.accentColor || '#38bdf8',
      hairStyle: c.hairStyle || 'short_fade',
      bodyType: c.bodyType || 'hero_athletic',
      outfitStyle: c.outfitStyle || 'street_hoodie',
      outfitPattern: c.outfitPattern || 'solid',
      headgear: c.headgear || 'none',
      chestBadge: c.chestBadge || 'none',
      facePreset: c.facePreset || 'youth_bright',
      expression: c.expression || 'determined',
      level: idx === 0 ? 1 : 3,
    })
  );

  const hero = roster[0] || normalizeCharacter(DEFAULT_CHARACTER);
  const castForGroups = roster.slice(1, 4);

  const scenes: SceneItem[] = (plan.scenes || []).map((sc, idx) => {
    const loc: LocationMode = sc.locationMode || 'exterior';
    const wantGroup = loc === 'mahalla_table' || (sc.castOnStage ?? 1) >= 3;
    return {
      id: `scene-ai-${Date.now()}-${idx}`,
      title: sc.title || `${idx + 1}-sahna`,
      narrationText: sc.narrationText || '',
      whyHappens: sc.whyHappens || '',
      heroReaction: sc.heroReaction || '',
      duration: Math.max(3, Math.min(25, Number(sc.duration) || 5)),
      cityId: sc.cityId || plan.cityTheme || params.cityId,
      locationMode: loc,
      timeOfDay: sc.timeOfDay || 'day',
      weather: sc.weather || 'none',
      cameraPreset: sc.cameraPreset || (idx === 0 ? 'wide_establishing' : 'medium_shot'),
      animation: sc.animation || (loc === 'mahalla_table' ? 'sit' : 'talk'),
      expression: sc.expression || 'determined',
      secondaryCast:
        idx === 0
          ? 'clout_officer'
          : loc === 'mahalla_table'
          ? 'mahalla_elder'
          : sc.enemyType !== 'none'
          ? 'none'
          : idx % 2 === 1
          ? 'mom_blogger'
          : 'none',
      secondaryAnimation: loc === 'mahalla_table' ? 'sit' : 'talk',
      groupActors: wantGroup
        ? castForGroups.map((member, slotIdx) => ({
            castId: member.id || `cast-ai-${slotIdx + 1}`,
            animation: loc === 'mahalla_table' ? 'sit' : 'talk',
            seatOrSlot: slotIdx + 1,
          }))
        : [],
      hudPriceOrTag: sc.hudPriceOrTag || '',
      enemyType: sc.enemyType || 'none',
      heroLevelOverride: idx === plan.scenes.length - 1 ? 12 : idx + 1,
      abilityEffect: idx === plan.scenes.length - 1 ? 'nova_awakening' : null,
      vfxEffect: sc.vfxEffect || 'none',
      npcPanic: Boolean(sc.npcPanic),
      transition: sc.transition || (idx === 0 ? 'cut' : 'fade_black'),
      showLevelBanner: Boolean(sc.showLevelBanner),
      levelBannerText: sc.levelBannerText || '',
    };
  });

  return {
    id: `proj-ai-${Date.now()}`,
    title: plan.title || 'Yangi Roblox Hikoya',
    createdAt: now,
    updatedAt: now,
    cityTheme: plan.cityTheme || params.cityId,
    aspectRatio: '9:16',
    fps: 30,
    targetDurationSec: params.durationSec,
    visualStylePreset: params.visualStyle,
    story: {
      cityLaw: plan.story?.cityLaw || '',
      mysteryHook: plan.story?.mysteryHook || '',
      twistNote: plan.story?.twistNote || '',
      endingHook: plan.story?.endingHook || '',
      episodeNumber: plan.story?.episodeNumber || 1,
    },
    character: hero,
    castRoster: roster.length > 0 ? roster : [hero],
    scenes,
    subtitles: createSubtitleLinesFromScenes(scenes),
    subtitleStyle: {
      position: 'bottom',
      theme: 'frosted_gold',
      fontSize: 54,
      showOutline: true,
      uppercase: false,
    },
    audio: {
      narrationFileId: null,
      narrationFileName: null,
      narrationDuration: 0,
      narrationVolume: 1.0,
      narrationOffset: 0,
      musicMood: params.cityId === 'blogger' ? 'epic_rise' : 'mystery_pulse',
      customMusicFileId: null,
      customMusicFileName: null,
      musicVolume: 0.32,
      sfxVolume: 0.72,
      sfxCues: [
        { id: 'sfx-ai-1', type: 'portal_whoosh', time: 4.0, volume: 0.7 },
        { id: 'sfx-ai-2', type: 'heartbeat', time: 10.0, volume: 0.75 },
        { id: 'sfx-ai-3', type: 'level_up', time: Math.max(14, params.durationSec - 6), volume: 0.9 },
      ],
    },
  };
}

export interface AssistantScenePatch {
  sceneIndex: number;
  title?: string;
  narrationText?: string;
  duration?: number;
  cameraPreset?: CameraPreset;
  animation?: CharacterAnimation;
  expression?: FacialExpression;
  locationMode?: LocationMode;
  timeOfDay?: TimeOfDay;
  weather?: WeatherType;
  vfxEffect?: VfxType;
}

export interface AssistantResponse {
  reply: string;
  patchTitle?: string;
  cityLaw?: string;
  endingHook?: string;
  sceneUpdates?: AssistantScenePatch[];
}

export async function askAiDirectorAssistant(params: {
  message: string;
  lang: StudioLanguage;
  project: StudioProject;
}): Promise<AssistantResponse> {
  const projectSummary = {
    title: params.project.title,
    cityTheme: params.project.cityTheme,
    story: params.project.story,
    scenes: params.project.scenes.map((s, i) => ({
      sceneIndex: i,
      title: s.title,
      duration: s.duration,
      narrationText: s.narrationText,
      locationMode: s.locationMode,
      cameraPreset: s.cameraPreset,
      animation: s.animation,
      timeOfDay: s.timeOfDay,
    })),
  };

  const res = await postJson<{ ok: boolean; result: AssistantResponse }>('/api/ai/assistant', {
    message: params.message,
    lang: params.lang,
    projectSummary,
  });
  return res.result;
}

export type TtsVoiceName = 'Puck' | 'Kore' | 'Charon' | 'Fenrir' | 'Zephyr';

export async function generateAndStoreAiNarration(params: {
  text: string;
  voice: TtsVoiceName;
  lang: StudioLanguage;
}): Promise<{ fileId: string; fileName: string; duration: number }> {
  const style =
    params.lang === 'uz'
      ? 'Natural Uzbek animated storyteller, energetic suspenseful hook, crisp pacing'
      : 'Clear animated storyteller, expressive suspenseful pacing';

  const res = await postJson<{
    ok: boolean;
    mimeType: string;
    audioBase64: string;
    voice: TtsVoiceName;
  }>('/api/ai/tts', {
    text: params.text,
    voice: params.voice,
    style,
    lang: params.lang,
  });

  const binary = atob(res.audioBase64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: res.mimeType || 'audio/wav' });

  // Measure duration cleanly via AudioContext
  let duration = Math.max(4, Math.round(params.text.split(/\s+/).length * 0.42));
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      const ctx = new AudioCtx();
      const ab = await blob.arrayBuffer();
      const decoded = await ctx.decodeAudioData(ab);
      duration = Number(decoded.duration.toFixed(2));
      await ctx.close().catch(() => {});
    }
  } catch {
    // Fallback to word-estimate duration if browser decode unavailable
  }

  const fileId = `tts-${Date.now()}`;
  const fileName = `AI-Voice-${res.voice}.wav`;
  await saveAudioBlob(fileId, blob);

  return { fileId, fileName, duration };
}
