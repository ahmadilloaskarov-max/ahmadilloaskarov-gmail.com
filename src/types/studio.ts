export type AppStudioView =
  | 'create-film'
  | 'scene-studio'
  | 'cast-worlds'
  | 'timeline'
  | 'export-center'
  | 'saved-projects';

// Backwards-compatible alias for legacy view switching helpers
export type StudioSection =
  | AppStudioView
  | 'dashboard'
  | 'new-project'
  | 'story-creator'
  | 'character-editor'
  | 'audio-studio'
  | 'subtitle-editor';

export type StudioLanguage = 'uz' | 'en';

export type BeginnerStep = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

// 5 Primary Story Worlds + 4 preserved legacy worlds
export type CityId =
  | 'blogger'
  | 'vaqt'
  | 'mashhur'
  | 'pul'
  | 'sirli'
  | 'sohil'
  | 'muz'
  | 'qum'
  | 'zulmat';

export type TimeOfDay = 'day' | 'sunset' | 'night' | 'midnight' | 'storm';

export type LocationMode = 'exterior' | 'interior' | 'rooftop' | 'plaza' | 'mahalla_table';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export type WeatherType = 'none' | 'rain' | 'snow' | 'embers' | 'ash';

export type CameraPreset =
  | 'wide_establishing'
  | 'closeup_hero'
  | 'medium_shot'
  | 'over_the_shoulder'
  | 'low_hero'
  | 'orbit_dramatic'
  | 'chase_run'
  | 'top_reveal'
  | 'dynamic_zoom'
  | 'battle_split';

export type CharacterAnimation =
  | 'idle'
  | 'walk'
  | 'run'
  | 'jump'
  | 'turn'
  | 'look_around'
  | 'talk'
  | 'dodge'
  | 'sit'
  | 'fall'
  | 'fight'
  | 'react_shock'
  | 'use_ability'
  | 'awaken';

export type SecondaryCastId =
  | 'none'
  | 'mom_blogger'
  | 'dad_blogger'
  | 'grandma_50k'
  | 'clout_officer'
  | 'rival_creator'
  | 'butcher_chef'
  | 'mahalla_elder';

export type SecondaryAnimation =
  | 'idle'
  | 'talk'
  | 'walk'
  | 'sit'
  | 'react_shock'
  | 'record_video'
  | 'deny_stop';

export type VfxType =
  | 'none'
  | 'energy_aura'
  | 'magic_particles'
  | 'smoke'
  | 'explosion'
  | 'lightning'
  | 'energy_wave'
  | 'portal'
  | 'ability_burst';

export type FacialExpression =
  | 'calm'
  | 'determined'
  | 'shocked'
  | 'angry'
  | 'smile'
  | 'awakened';

export type HairStyle =
  | 'spiky'
  | 'swept'
  | 'hood'
  | 'crown'
  | 'short_fade'
  | 'blogger_wave'
  | 'elder_bun'
  | 'cap_backwards';

export type BodyType =
  | 'slim_teen'
  | 'hero_athletic'
  | 'tall_exec'
  | 'compact_elder'
  | 'sturdy_heavy';

export type OutfitStyle =
  | 'street_hoodie'
  | 'blogger_blazer'
  | 'cozy_cardigan'
  | 'city_coat'
  | 'hero_jacket'
  | 'tracksuit';

export type OutfitPattern =
  | 'solid'
  | 'gingham'
  | 'striped'
  | 'chapan'
  | 'suit'
  | 'school_crest';

export type HeadgearType =
  | 'none'
  | 'chef_toque'
  | 'police_cap'
  | 'uzbek_doppi'
  | 'headscarf'
  | 'blindfold'
  | 'crown'
  | 'cap_backwards'
  | 'headphones';

export type ChestBadgeType =
  | 'none'
  | 'timer_12'
  | 'speed_10'
  | 'vip_50k'
  | 'dollar_tag';

export type AccessoryType =
  | 'none'
  | 'glasses'
  | 'sunglasses'
  | 'headscarf'
  | 'selfie_phone'
  | 'headphones'
  | 'microphone';

export type WalkStyle =
  | 'confident'
  | 'bounce'
  | 'calm_elder'
  | 'hurry'
  | 'heroic';

export type FacePreset =
  | 'youth_bright'
  | 'dad_mustache'
  | 'mom_glam'
  | 'grandma_warm'
  | 'cool_gamer'
  | 'creepy_chef'
  | 'strict_officer';

export type EnemyType = 'none' | 'shadow_golem' | 'frost_sentinel' | 'sand_warden';

export type AbilityId =
  | 'dark_shield'
  | 'lightning_step'
  | 'shadow_blade'
  | 'time_freeze'
  | 'nova_awakening';

export type SceneTransition = 'fade_black' | 'flash_blue' | 'cut' | 'zoom_fade';

export type SfxType =
  | 'thunder'
  | 'sword_slash'
  | 'level_up'
  | 'portal_whoosh'
  | 'heartbeat'
  | 'impact_boom'
  | 'footsteps';

export type MusicMood = 'none' | 'mystery_pulse' | 'epic_rise' | 'frost_ambient' | 'battle_drums';

export type SubtitlePosition = 'bottom' | 'center' | 'top';

export type SubtitleTheme =
  | 'frosted_gold'
  | 'yellow_outline'
  | 'white_outline'
  | 'cinematic_bold'
  | 'neon_edge'
  | 'golden_story'
  | 'soft_card';

export type CastRole = 'hero' | 'ally' | 'antagonist' | 'elder' | 'authority';

export interface CharacterConfig {
  id?: string;
  role?: CastRole;
  name: string;
  skinColor: string;
  jacketColor: string;
  shirtColor: string;
  pantsColor: string;
  shoeColor: string;
  hairColor: string;
  accentColor: string;
  hairStyle: HairStyle;
  bodyType?: BodyType;
  outfitStyle?: OutfitStyle;
  outfitPattern?: OutfitPattern;
  headgear?: HeadgearType;
  chestBadge?: ChestBadgeType;
  accessory?: AccessoryType;
  walkStyle?: WalkStyle;
  facePreset?: FacePreset;
  hasCape: boolean;
  hasWeapon: boolean;
  expression: FacialExpression;
  level: number;
  xp: number;
  maxXp: number;
  unlockedAbilities: AbilityId[];
  activeAbility: AbilityId | null;
  hiddenMissionTitle: string;
  hiddenMissionProgress: number;
  hiddenMissionTarget: number;
}

export interface SceneActorSlot {
  castId: string;
  animation: CharacterAnimation;
  seatOrSlot: number;
}

export interface SceneItem {
  id: string;
  title: string;
  narrationText: string;
  whyHappens: string;
  heroReaction: string;
  duration: number; // seconds
  cityId: CityId;
  locationMode?: LocationMode;
  timeOfDay: TimeOfDay;
  weather: WeatherType;
  cameraPreset: CameraPreset;
  animation: CharacterAnimation;
  expression: FacialExpression;
  secondaryCast?: SecondaryCastId;
  secondaryAnimation?: SecondaryAnimation;
  groupActors?: SceneActorSlot[];
  hudPriceOrTag?: string;
  enemyType: EnemyType;
  heroLevelOverride: number | null;
  abilityEffect: AbilityId | null;
  vfxEffect?: VfxType;
  npcPanic?: boolean;
  transition: SceneTransition;
  showLevelBanner: boolean;
  levelBannerText: string;
}

export interface SubtitleItem {
  id: string;
  text: string;
  startTime: number;
  endTime: number;
}

export interface SubtitleStyle {
  position: SubtitlePosition;
  theme: SubtitleTheme;
  fontSize: number; // px relative to 1080x1920
  showOutline: boolean;
  uppercase: boolean;
}

export interface SfxCue {
  id: string;
  type: SfxType;
  time: number;
  volume: number;
}

export interface AudioConfig {
  narrationFileId: string | null;
  narrationFileName: string | null;
  narrationDuration: number;
  narrationVolume: number;
  narrationOffset: number;
  musicMood: MusicMood;
  customMusicFileId: string | null;
  customMusicFileName: string | null;
  musicVolume: number;
  sfxVolume: number;
  sfxCues: SfxCue[];
}

export interface StoryMeta {
  cityLaw: string;
  mysteryHook: string;
  twistNote: string;
  endingHook: string;
  episodeNumber: number;
}

export interface StudioProject {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  cityTheme: CityId;
  aspectRatio: '9:16';
  fps: 30;
  targetDurationSec?: number;
  visualStylePreset?: string;
  story: StoryMeta;
  character: CharacterConfig;
  castRoster?: CharacterConfig[];
  scenes: SceneItem[];
  subtitles: SubtitleItem[];
  subtitleStyle: SubtitleStyle;
  audio: AudioConfig;
}

export type ExportResolution = '1080x1920' | '720x1280';

export interface ExportSettings {
  resolution: ExportResolution;
  fps: 30;
  videoBitrateMbps: number;
  includeAudio: boolean;
  includeSubtitles: boolean;
  includeVignette: boolean;
  includeLevelBanners: boolean;
  graphicsQuality?: GraphicsQuality;
}

export interface ExportCapabilities {
  webCodecsSupported: boolean;
  h264Supported: boolean;
  h264CodecString: string | null;
  aacSupported: boolean;
  aacCodecString: string | null;
  mediaRecorderSupported: boolean;
  mediaRecorderMime: string | null;
  recommendedMode: 'mp4_webcodecs' | 'webm_fallback' | 'unsupported';
  notes: string[];
}

export interface ExportProgress {
  phase: 'idle' | 'preparing' | 'rendering' | 'audio' | 'muxing' | 'verifying' | 'done' | 'error' | 'cancelled';
  percent: number;
  currentFrame: number;
  totalFrames: number;
  currentSceneTitle: string;
  elapsedSec: number;
  etaSec: number;
  message: string;
  outputUrl: string | null;
  outputSizeBytes: number;
  outputFormat: 'mp4' | 'webm' | null;
  outputMime: string | null;
  outputFileName: string | null;
  verified?: boolean;
  verificationSummary?: string | null;
}
