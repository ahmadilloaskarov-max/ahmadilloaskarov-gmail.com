import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Mic,
  Music,
  Play,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import { optDesc, optLabel } from '../../data/i18n';
import {
  createSubtitleLinesFromScenes,
  formatTimecode,
  getSceneAtTime,
  getTotalDuration,
  MUSIC_MOODS,
  SFX_OPTIONS,
  SUBTITLE_THEME_OPTIONS,
} from '../../data/presets';
import {
  AiServiceError,
  generateAndStoreAiNarration,
  TtsVoiceName,
} from '../../services/aiService';
import { previewSfx, scheduleProceduralMusic } from '../../services/audioEngine';
import { deleteAudioBlob, getAudioBlob, saveAudioBlob } from '../../services/storage';
import {
  AudioConfig,
  GraphicsQuality,
  MusicMood,
  SceneItem,
  SfxCue,
  SfxType,
  StoryMeta,
  StudioLanguage,
  StudioProject,
  SubtitleItem,
  SubtitleStyle,
} from '../../types/studio';
import { StudioViewport } from '../StudioViewport';

interface StoryCreatorViewProps {
  project: StudioProject;
  lang?: StudioLanguage;
  onUpdateStory: (patch: Partial<StoryMeta>) => void;
  onUpdateScene: (idx: number, patch: Partial<SceneItem>) => void;
  onAddScene: () => void;
  onSyncSubtitlesFromScript: () => void;
}

export const StoryCreatorView: React.FC<StoryCreatorViewProps> = ({
  project,
  lang = 'uz',
  onUpdateStory,
  onUpdateScene,
  onAddScene,
  onSyncSubtitlesFromScript,
}) => {
  const firstNarration = project.scenes[0]?.narrationText?.trim() || '';
  const startsWithRule = firstNarration.toLowerCase().startsWith('bu shaharda');

  const enforceOpening = () => {
    if (!project.scenes[0]) return;
    if (!startsWithRule) {
      onUpdateScene(0, {
        narrationText: `Bu shaharda gʻalati bir qonun bor. ${firstNarration}`.trim(),
      });
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1e2230] pb-5">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">
            {lang === 'uz' ? 'Hikoya ssenariysi (Oʻzbekcha)' : 'Story Creator (Uzbek)'}
          </h1>
          <p className="mt-1 text-sm text-[#94a3b8]">
            {lang === 'uz'
              ? 'Har bir sahna uchun sodda va jonli oʻzbekcha matn hamda shahar qoidalarini yozing.'
              : 'Simple, natural Uzbek storytelling synchronized directly with your 3D scenes.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onSyncSubtitlesFromScript}
          className="flex items-center gap-1.5 rounded-lg bg-[#4f46e5] px-4 py-2 text-xs font-semibold text-white hover:bg-[#4338ca] whitespace-nowrap shrink-0"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          {lang === 'uz' ? 'Matndan subtitr yaratish' : 'Generate Subtitles from Script'}
        </button>
      </div>

      {/* Mandatory Opening Check */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs ${
          startsWithRule
            ? 'border-emerald-500/35 bg-emerald-950/20 text-emerald-200'
            : 'border-amber-500/40 bg-amber-950/25 text-amber-200'
        }`}
      >
        <div className="flex items-center gap-2">
          {startsWithRule ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0" />
          )}
          <span>
            {startsWithRule
              ? lang === 'uz'
                ? 'Hikoya boshlanishi tayyor: 1-sahna "Bu shaharda..." bilan boshlangan.'
                : 'Episode opening verified: starts with "Bu shaharda..."'
              : lang === 'uz'
              ? 'Muhim qoida: har bir qism 1-sahnada "Bu shaharda..." jumlasi bilan boshlanishi kerak.'
              : 'Mandatory rule: Every episode must begin with "Bu shaharda..."'}
          </span>
        </div>
        {!startsWithRule && (
          <button
            type="button"
            onClick={enforceOpening}
            className="rounded-md bg-amber-500/20 px-2.5 py-1 font-medium text-amber-100 hover:bg-amber-500/30 whitespace-nowrap shrink-0"
          >
            {lang === 'uz' ? 'Boshlanishini toʻgʻrilash' : 'Fix Opening'}
          </button>
        )}
      </div>

      {/* World Lore & Episode Structure */}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1.5">
          <span className="text-xs font-medium text-[#cbd5e1]">
            {lang === 'uz' ? 'Shahar qonuni yoki gʻalati qoidasi' : 'City Law / Unusual Rule'}
          </span>
          <textarea
            rows={2}
            value={project.story.cityLaw}
            onChange={(e) => onUpdateStory({ cityLaw: e.target.value })}
            className="w-full rounded-lg border border-[#2a2e42] bg-[#11131b] px-3 py-2 text-sm text-white focus:border-[#6366f1] focus:outline-none"
          />
        </label>
        <label className="space-y-1.5">
          <span className="text-xs font-medium text-[#cbd5e1]">
            {lang === 'uz' ? 'Boshlangʻich sir' : 'Mystery Hook'}
          </span>
          <textarea
            rows={2}
            value={project.story.mysteryHook}
            onChange={(e) => onUpdateStory({ mysteryHook: e.target.value })}
            className="w-full rounded-lg border border-[#2a2e42] bg-[#11131b] px-3 py-2 text-sm text-white focus:border-[#6366f1] focus:outline-none"
          />
        </label>
        <label className="space-y-1.5">
          <span className="text-xs font-medium text-[#cbd5e1]">
            {lang === 'uz' ? 'Kutilmagan burilish' : 'Unexpected Development / Twist'}
          </span>
          <textarea
            rows={2}
            value={project.story.twistNote}
            onChange={(e) => onUpdateStory({ twistNote: e.target.value })}
            className="w-full rounded-lg border border-[#2a2e42] bg-[#11131b] px-3 py-2 text-sm text-white focus:border-[#6366f1] focus:outline-none"
          />
        </label>
        <label className="space-y-1.5">
          <span className="text-xs font-medium text-[#cbd5e1]">
            {lang === 'uz' ? 'Yakuniy qiziqtiruvchi jumla' : 'Episode Ending Hook'}
          </span>
          <textarea
            rows={2}
            value={project.story.endingHook}
            onChange={(e) => onUpdateStory({ endingHook: e.target.value })}
            className="w-full rounded-lg border border-[#2a2e42] bg-[#11131b] px-3 py-2 text-sm text-white focus:border-[#6366f1] focus:outline-none"
          />
        </label>
      </div>

      {/* Scene-by-Scene Script Beats */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-white">
            {lang === 'uz' ? 'Sahnalar boʻyicha hikoya matni' : 'Scene-by-scene narration'}
          </h2>
          <button
            type="button"
            onClick={onAddScene}
            className="flex items-center gap-1 rounded-lg border border-[#2b2f44] bg-[#141724] px-3 py-1.5 text-xs font-medium text-[#e2e8f0] hover:bg-[#1d2134] whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            {lang === 'uz' ? 'Sahna qoʻshish' : 'Add Scene Beat'}
          </button>
        </div>

        <div className="space-y-4">
          {project.scenes.map((sc, idx) => (
            <div key={sc.id} className="rounded-xl border border-[#222536] bg-[#11131b] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <input
                  type="text"
                  value={sc.title}
                  onChange={(e) => onUpdateScene(idx, { title: e.target.value })}
                  className="bg-transparent font-display text-base font-semibold text-white focus:outline-none"
                />
                <span className="font-mono-nums text-xs text-[#8b93ab]">
                  {sc.duration} {lang === 'uz' ? 'soniya' : 's'}
                </span>
              </div>

              <label className="block space-y-1">
                <span className="text-[11px] font-medium text-[#94a3b8]">
                  {lang === 'uz' ? 'Hikoyachi matni (Oʻzbekcha)' : 'Narrator Script (Uzbek)'}
                </span>
                <textarea
                  rows={2}
                  value={sc.narrationText}
                  onChange={(e) => onUpdateScene(idx, { narrationText: e.target.value })}
                  className="w-full rounded-lg border border-[#262a3d] bg-[#0c0e14] px-3 py-2 text-sm text-white focus:border-[#6366f1] focus:outline-none"
                />
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block space-y-1">
                  <span className="text-[11px] text-[#8b93ab]">
                    {lang === 'uz' ? 'Nega bu voqea sodir boʻldi' : 'Why this happens'}
                  </span>
                  <input
                    type="text"
                    value={sc.whyHappens}
                    onChange={(e) => onUpdateScene(idx, { whyHappens: e.target.value })}
                    className="w-full rounded-lg border border-[#262a3d] bg-[#0c0e14] px-3 py-1.5 text-xs text-[#e2e8f0] focus:border-[#6366f1] focus:outline-none"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[11px] text-[#8b93ab]">
                    {lang === 'uz' ? 'Qahramonning munosabati' : 'Protagonist reaction'}
                  </span>
                  <input
                    type="text"
                    value={sc.heroReaction}
                    onChange={(e) => onUpdateScene(idx, { heroReaction: e.target.value })}
                    className="w-full rounded-lg border border-[#262a3d] bg-[#0c0e14] px-3 py-1.5 text-xs text-[#e2e8f0] focus:border-[#6366f1] focus:outline-none"
                  />
                </label>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

interface AudioStudioViewProps {
  project: StudioProject;
  lang?: StudioLanguage;
  onUpdateAudio: (patch: Partial<AudioConfig>) => void;
}

export const AudioStudioView: React.FC<AudioStudioViewProps> = ({
  project,
  lang = 'uz',
  onUpdateAudio,
}) => {
  const { audio } = project;
  const totalDur = getTotalDuration(project.scenes);
  const [narrationUrl, setNarrationUrl] = useState<string | null>(null);
  const [musicUrl, setMusicUrl] = useState<string | null>(null);
  const [newSfxType, setNewSfxType] = useState<SfxType>('thunder');
  const [newSfxTime, setNewSfxTime] = useState(2);
  const [ttsVoice, setTtsVoice] = useState<TtsVoiceName>('Puck');
  const [ttsLoading, setTtsLoading] = useState(false);
  const [ttsError, setTtsError] = useState<string | null>(null);
  const musicPreviewCtxRef = useRef<AudioContext | null>(null);
  const [isPreviewingMusic, setIsPreviewingMusic] = useState(false);

  const handleGenerateAiVoice = async () => {
    const scriptText = project.scenes
      .map((s) => s.narrationText.trim())
      .filter(Boolean)
      .join(' ');
    if (!scriptText || ttsLoading) return;
    setTtsError(null);
    setTtsLoading(true);
    try {
      const res = await generateAndStoreAiNarration({
        text: scriptText,
        voice: ttsVoice,
        lang,
      });
      onUpdateAudio({
        narrationFileId: res.fileId,
        narrationFileName: res.fileName,
        narrationDuration: res.duration,
      });
    } catch (err) {
      if (err instanceof AiServiceError) {
        const hint = lang === 'uz' ? err.hintUz : err.hintEn;
        setTtsError(`${err.message}${hint ? ` — ${hint}` : ''}`);
      } else {
        setTtsError(
          err instanceof Error
            ? err.message
            : lang === 'uz'
            ? 'AI ovoz yaratishda xatolik yuz berdi.'
            : 'TTS generation failed.'
        );
      }
    } finally {
      setTtsLoading(false);
    }
  };

  useEffect(() => {
    let activeUrl: string | null = null;
    if (audio.narrationFileId) {
      getAudioBlob(audio.narrationFileId).then((blob) => {
        if (blob) {
          activeUrl = URL.createObjectURL(blob);
          setNarrationUrl(activeUrl);
        }
      });
    } else {
      setNarrationUrl(null);
    }
    return () => {
      if (activeUrl) URL.revokeObjectURL(activeUrl);
    };
  }, [audio.narrationFileId]);

  useEffect(() => {
    let activeUrl: string | null = null;
    if (audio.customMusicFileId) {
      getAudioBlob(audio.customMusicFileId).then((blob) => {
        if (blob) {
          activeUrl = URL.createObjectURL(blob);
          setMusicUrl(activeUrl);
        }
      });
    } else {
      setMusicUrl(null);
    }
    return () => {
      if (activeUrl) URL.revokeObjectURL(activeUrl);
    };
  }, [audio.customMusicFileId]);

  const handleNarrationUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const id = `narration-${Date.now()}`;
    await saveAudioBlob(id, file);

    // Decode duration for timeline sync
    let duration = 0;
    try {
      const url = URL.createObjectURL(file);
      const probe = new Audio(url);
      await new Promise<void>((res) => {
        probe.onloadedmetadata = () => {
          duration = Number.isFinite(probe.duration) ? probe.duration : 0;
          res();
        };
        probe.onerror = () => res();
      });
      URL.revokeObjectURL(url);
    } catch {
      duration = 0;
    }

    onUpdateAudio({
      narrationFileId: id,
      narrationFileName: file.name,
      narrationDuration: duration,
    });
    e.target.value = '';
  };

  const handleMusicUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const id = `music-${Date.now()}`;
    await saveAudioBlob(id, file);
    onUpdateAudio({
      customMusicFileId: id,
      customMusicFileName: file.name,
    });
    e.target.value = '';
  };

  const toggleMusicPreview = () => {
    if (isPreviewingMusic && musicPreviewCtxRef.current) {
      musicPreviewCtxRef.current.close().catch(() => {});
      musicPreviewCtxRef.current = null;
      setIsPreviewingMusic(false);
      return;
    }
    if (audio.musicMood === 'none') return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    musicPreviewCtxRef.current = ctx;
    scheduleProceduralMusic(ctx, ctx.destination, audio.musicMood, 10, audio.musicVolume);
    setIsPreviewingMusic(true);
    setTimeout(() => {
      if (musicPreviewCtxRef.current === ctx) {
        ctx.close().catch(() => {});
        musicPreviewCtxRef.current = null;
        setIsPreviewingMusic(false);
      }
    }, 10000);
  };

  const addSfxCue = () => {
    const cue: SfxCue = {
      id: `sfx-${Date.now()}`,
      type: newSfxType,
      time: Math.max(0, Math.min(totalDur, newSfxTime)),
      volume: 0.8,
    };
    onUpdateAudio({ sfxCues: [...audio.sfxCues, cue].sort((a, b) => a.time - b.time) });
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="border-b border-[#1e2230] pb-5">
        <h1 className="font-display text-2xl font-bold text-white">
          {lang === 'uz' ? 'Ovoz va musiqa studiyasi' : 'Audio Studio'}
        </h1>
        <p className="mt-1 text-sm text-[#94a3b8]">
          {lang === 'uz'
            ? 'AI yordamida oʻzbekcha ovoz yozing yoki tayyor ovoz fayl yuklang, fon musiqasi va tovush effektlarini moslang.'
            : 'Generate AI narration audio or upload your own MP3 / WAV, and mix music plus SFX.'}
        </p>
      </div>

      {/* Narration Upload & AI TTS Card */}
      <section className="rounded-xl border border-[#222536] bg-[#11131b] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              {lang === 'uz' ? 'Hikoyachi ovozi' : 'Narration Track'}
            </h2>
            <p className="text-xs text-[#8b93ab]">
              {lang === 'uz'
                ? 'Ssenariydan avtomatik AI ovoz yarating yoki oʻzingizning ovoz faylingizni yuklang.'
                : 'Generate an instant AI storyteller voice from your script, or upload MP3 / WAV audio.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={ttsVoice}
              onChange={(e) => setTtsVoice(e.target.value as TtsVoiceName)}
              className="rounded-lg border border-[#2a2e42] bg-[#0c0e14] px-2.5 py-2 text-xs text-white focus:border-[#6366f1] focus:outline-none"
              aria-label={lang === 'uz' ? 'Hikoyachi ovozini tanlash' : 'AI Voice Selection'}
            >
              <option value="Puck">
                {lang === 'uz' ? 'Shoxrux (Jonli va tezkor)' : 'Puck (Energetic)'}
              </option>
              <option value="Charon">
                {lang === 'uz' ? 'Temur (Sirli va chuqur)' : 'Charon (Deep Mystery)'}
              </option>
              <option value="Kore">
                {lang === 'uz' ? 'Madina (Tiniq va iliq)' : 'Kore (Clear Warm)'}
              </option>
              <option value="Fenrir">
                {lang === 'uz' ? 'Bobur (Keskin va hayajonli)' : 'Fenrir (Dramatic)'}
              </option>
              <option value="Zephyr">
                {lang === 'uz' ? 'Sardor (Xotirjam)' : 'Zephyr (Calm)'}
              </option>
            </select>
            <button
              type="button"
              disabled={ttsLoading}
              onClick={handleGenerateAiVoice}
              className="flex items-center gap-1.5 rounded-lg bg-[#7c3aed] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#6d28d9] disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {ttsLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Mic className="h-3.5 w-3.5" />}
              {ttsLoading
                ? lang === 'uz'
                  ? 'Ovoz yozilmoqda...'
                  : 'Generating Voice...'
                : lang === 'uz'
                ? 'AI bilan ovoz yaratish'
                : 'AI Voice (TTS)'}
            </button>
            <label className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#4f46e5] px-4 py-2 text-xs font-semibold text-white hover:bg-[#4338ca] whitespace-nowrap shrink-0">
              <Upload className="h-3.5 w-3.5" />
              {lang === 'uz' ? 'Ovoz fayl yuklash (MP3 / WAV)' : 'Upload MP3 / WAV'}
              <input type="file" accept="audio/*" onChange={handleNarrationUpload} className="hidden" />
            </label>
          </div>
        </div>

        {ttsError && (
          <div className="rounded-lg border border-red-500/40 bg-red-950/30 px-3.5 py-2.5 text-xs text-red-200">
            {ttsError}
          </div>
        )}

        {audio.narrationFileName ? (
          <div className="space-y-3 rounded-lg border border-[#262a3f] bg-[#0c0e14] p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-white">{audio.narrationFileName}</p>
                <p className="font-mono-nums text-xs text-[#8b93ab]">
                  {lang === 'uz' ? 'Davomiyligi:' : 'Duration:'} {formatTimecode(audio.narrationDuration)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (audio.narrationFileId) deleteAudioBlob(audio.narrationFileId);
                  onUpdateAudio({ narrationFileId: null, narrationFileName: null, narrationDuration: 0 });
                }}
                className="rounded-lg border border-[#2b2f44] p-1.5 text-[#94a3b8] hover:text-red-300"
                aria-label={lang === 'uz' ? 'Ovozni olib tashlash' : 'Remove narration'}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
            {narrationUrl && <audio src={narrationUrl} controls className="w-full h-9" />}
          </div>
        ) : (
          <p className="rounded-lg border border-dashed border-[#2b2f44] p-4 text-center text-xs text-[#7c849d]">
            {lang === 'uz'
              ? 'Hali ovoz qoʻshilmagan. AI tugmasini bosing yoki tayyor ovoz faylingizni yuklang.'
              : 'No narration uploaded yet. Generate an AI voice or upload your MP3 / WAV here.'}
          </p>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-[#cbd5e1]">
                {lang === 'uz' ? 'Ovoz balandligi' : 'Narration Volume'}
              </span>
              <span className="font-mono-nums text-[#818cf8]">{Math.round(audio.narrationVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1.5}
              step={0.05}
              value={audio.narrationVolume}
              onChange={(e) => onUpdateAudio({ narrationVolume: Number(e.target.value) })}
              className="studio-slider w-full"
            />
          </div>
          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-[#cbd5e1]">
                {lang === 'uz' ? 'Boshlanish kechikishi' : 'Start Offset'}
              </span>
              <span className="font-mono-nums text-[#818cf8]">
                {audio.narrationOffset.toFixed(1)} {lang === 'uz' ? 'soniya' : 's'}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={Math.max(5, totalDur * 0.5)}
              step={0.1}
              value={audio.narrationOffset}
              onChange={(e) => onUpdateAudio({ narrationOffset: Number(e.target.value) })}
              className="studio-slider w-full"
            />
          </div>
        </div>
      </section>

      {/* Background Music */}
      <section className="rounded-xl border border-[#222536] bg-[#11131b] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Music className="h-4 w-4 text-[#818cf8]" />
            <h2 className="font-display text-base font-semibold text-white">
              {lang === 'uz' ? 'Fon musiqasi' : 'Background Soundtrack'}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleMusicPreview}
              className="flex items-center gap-1 rounded-lg border border-[#2b2f44] bg-[#141724] px-3 py-1.5 text-xs font-medium text-[#e2e8f0] hover:bg-[#1d2134] whitespace-nowrap shrink-0"
            >
              <Play className="h-3 w-3" />
              {isPreviewingMusic
                ? lang === 'uz'
                  ? 'Toʻxtatish'
                  : 'Stop Preview'
                : lang === 'uz'
                ? 'Tinglab koʻrish'
                : 'Preview Mood'}
            </button>
            <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#2b2f44] bg-[#141724] px-3 py-1.5 text-xs font-medium text-[#e2e8f0] hover:bg-[#1d2134] whitespace-nowrap shrink-0">
              <Upload className="h-3 w-3" />
              {lang === 'uz' ? 'Oʻz musiqangiz' : 'Custom MP3'}
              <input type="file" accept="audio/*" onChange={handleMusicUpload} className="hidden" />
            </label>
          </div>
        </div>

        <div className="grid gap-2 sm:grid-cols-5">
          {MUSIC_MOODS.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onUpdateAudio({ musicMood: m.id as MusicMood })}
              className={`rounded-lg border p-2.5 text-left transition-colors ${
                audio.musicMood === m.id
                  ? 'border-[#6366f1] bg-[#1b1f38] text-white'
                  : 'border-[#222536] bg-[#0c0e14] text-[#94a3b8] hover:text-white'
              }`}
            >
              <span className="block text-xs font-medium">{optLabel(m, lang)}</span>
              <span className="block text-[10px] text-[#7c849d]">{optDesc(m, lang)}</span>
            </button>
          ))}
        </div>

        {audio.customMusicFileName && musicUrl && (
          <div className="space-y-2 rounded-lg border border-[#262a3f] bg-[#0c0e14] p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="truncate text-white">
                {lang === 'uz' ? 'Yuklangan musiqa:' : 'Custom:'} {audio.customMusicFileName}
              </span>
              <button
                type="button"
                onClick={() => {
                  if (audio.customMusicFileId) deleteAudioBlob(audio.customMusicFileId);
                  onUpdateAudio({ customMusicFileId: null, customMusicFileName: null });
                }}
                className="text-red-300 hover:underline"
              >
                {lang === 'uz' ? 'Olib tashlash' : 'Remove'}
              </button>
            </div>
            <audio src={musicUrl} controls className="w-full h-8" />
          </div>
        )}

        <div className="space-y-1">
          <div className="flex justify-between text-xs">
            <span className="text-[#cbd5e1]">
              {lang === 'uz' ? 'Musiqa balandligi' : 'Music Volume'}
            </span>
            <span className="font-mono-nums text-[#818cf8]">{Math.round(audio.musicVolume * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={audio.musicVolume}
            onChange={(e) => onUpdateAudio({ musicVolume: Number(e.target.value) })}
            className="studio-slider w-full"
          />
        </div>
      </section>

      {/* Sound Effects Timeline */}
      <section className="rounded-xl border border-[#222536] bg-[#11131b] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Volume2 className="h-4 w-4 text-[#818cf8]" />
            <h2 className="font-display text-base font-semibold text-white">
              {lang === 'uz' ? 'Tovush effektlari' : 'Sound Effects (SFX)'}
            </h2>
          </div>
          <span className="font-mono-nums text-xs text-[#8b93ab]">
            {lang === 'uz' ? 'Umumiy balandlik:' : 'Master SFX:'} {Math.round(audio.sfxVolume * 100)}%
          </span>
        </div>

        <input
          type="range"
          min={0}
          max={1.2}
          step={0.05}
          value={audio.sfxVolume}
          onChange={(e) => onUpdateAudio({ sfxVolume: Number(e.target.value) })}
          className="studio-slider w-full"
        />

        <div className="flex flex-wrap items-end gap-3 border-t border-[#202436] pt-4">
          <label className="space-y-1">
            <span className="text-[11px] text-[#94a3b8]">
              {lang === 'uz' ? 'Tovush turi' : 'Effect'}
            </span>
            <select
              value={newSfxType}
              onChange={(e) => setNewSfxType(e.target.value as SfxType)}
              className="rounded-lg border border-[#2a2e42] bg-[#0c0e14] px-3 py-2 text-xs text-white focus:border-[#6366f1] focus:outline-none"
            >
              {SFX_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {optLabel(opt, lang)}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-[11px] text-[#94a3b8]">
              {lang === 'uz' ? 'Vaqti (soniya)' : 'Time (sec)'}
            </span>
            <input
              type="number"
              min={0}
              max={totalDur}
              step={0.5}
              value={newSfxTime}
              onChange={(e) => setNewSfxTime(Number(e.target.value))}
              className="w-24 rounded-lg border border-[#2a2e42] bg-[#0c0e14] px-3 py-2 font-mono-nums text-xs text-white"
            />
          </label>
          <button
            type="button"
            onClick={() => previewSfx(newSfxType, audio.sfxVolume)}
            className="rounded-lg border border-[#2b2f44] px-3 py-2 text-xs font-medium text-[#e2e8f0] hover:bg-[#1e2235] whitespace-nowrap shrink-0"
          >
            {lang === 'uz' ? 'Sinab koʻrish' : 'Test Sound'}
          </button>
          <button
            type="button"
            onClick={addSfxCue}
            className="flex items-center gap-1 rounded-lg bg-[#4f46e5] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#4338ca] whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            {lang === 'uz' ? 'Qoʻshish' : 'Add Cue'}
          </button>
        </div>

        <div className="divide-y divide-[#1d2030] rounded-lg border border-[#202436] bg-[#0c0e14]">
          {audio.sfxCues.length === 0 ? (
            <p className="p-4 text-center text-xs text-[#7c849d]">
              {lang === 'uz' ? 'Hozircha tovush effektlari qoʻshilmagan.' : 'No SFX cues scheduled yet.'}
            </p>
          ) : (
            audio.sfxCues.map((cue) => {
              const sfxItem = SFX_OPTIONS.find((s) => s.id === cue.type);
              return (
                <div key={cue.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                  <div className="flex items-center gap-3">
                    <span className="font-mono-nums text-xs text-[#818cf8]">
                      {formatTimecode(cue.time)}
                    </span>
                    <span className="text-xs font-medium text-white">
                      {sfxItem ? optLabel(sfxItem, lang) : cue.type}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => previewSfx(cue.type, cue.volume * audio.sfxVolume)}
                      className="rounded border border-[#2b2f44] px-2 py-1 text-[11px] text-[#cbd5e1] hover:bg-[#1c2032]"
                    >
                      {lang === 'uz' ? 'Tinglash' : 'Play'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateAudio({ sfxCues: audio.sfxCues.filter((c) => c.id !== cue.id) })
                      }
                      className="text-[#94a3b8] hover:text-red-300"
                      aria-label={lang === 'uz' ? 'Tovushni oʻchirish' : 'Delete SFX'}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
};

interface SubtitleEditorViewProps {
  project: StudioProject;
  quality: GraphicsQuality;
  lang?: StudioLanguage;
  onUpdateSubtitles: (subs: SubtitleItem[]) => void;
  onUpdateSubtitleStyle: (patch: Partial<SubtitleStyle>) => void;
}

export const SubtitleEditorView: React.FC<SubtitleEditorViewProps> = ({
  project,
  quality,
  lang = 'uz',
  onUpdateSubtitles,
  onUpdateSubtitleStyle,
}) => {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const subs = project.subtitles;
  const activeSub = subs[Math.min(selectedIdx, Math.max(0, subs.length - 1))] || null;
  const totalDur = getTotalDuration(project.scenes);
  const previewTime = activeSub ? Math.min(totalDur - 0.05, Math.max(0, activeSub.startTime + 0.1)) : 0;
  const previewSlice = getSceneAtTime(project.scenes, previewTime);

  const updateLine = (idx: number, patch: Partial<SubtitleItem>) => {
    const next = subs.map((s, i) => (i === idx ? { ...s, ...patch } : s));
    onUpdateSubtitles(next);
  };

  const addLine = () => {
    const lastEnd = subs[subs.length - 1]?.endTime ?? 0;
    const next: SubtitleItem = {
      id: `sub-${Date.now()}`,
      text: lang === 'uz' ? 'Yangi subtitr matni...' : 'New subtitle text...',
      startTime: Number(Math.min(totalDur - 1, lastEnd).toFixed(2)),
      endTime: Number(Math.min(totalDur, lastEnd + 2.5).toFixed(2)),
    };
    onUpdateSubtitles([...subs, next]);
    setSelectedIdx(subs.length);
  };

  const autoSplit = () => {
    onUpdateSubtitles(createSubtitleLinesFromScenes(project.scenes));
    setSelectedIdx(0);
  };

  return (
    <div className="mx-auto max-w-7xl p-4 sm:p-6">
      <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
        {/* Left: Live Subtitle Preview on 3D Frame matched to selected line */}
        <div className="space-y-4">
          <StudioViewport
            scene={previewSlice.scene}
            localTime={previewSlice.localTime}
            globalTime={previewTime}
            character={project.character}
            castRoster={project.castRoster}
            subtitle={activeSub}
            subtitleStyle={project.subtitleStyle}
            quality={quality}
            lang={lang}
            showLevelBanners={false}
            maxWidthClass="max-w-[300px]"
          />
          <p className="text-center font-mono-nums text-[11px] text-[#8b93ab]">
            {previewSlice.scene.title} · {formatTimecode(previewTime)}
          </p>

          <div className="mx-auto max-w-[300px] space-y-3 rounded-xl border border-[#222536] bg-[#11131b] p-4">
            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-[#cbd5e1]">
                {lang === 'uz' ? 'Subtitr koʻrinishi' : 'Style Preset'}
              </span>
              <select
                value={project.subtitleStyle.theme}
                onChange={(e) =>
                  onUpdateSubtitleStyle({ theme: e.target.value as SubtitleStyle['theme'] })
                }
                className="w-full rounded-lg border border-[#2a2e42] bg-[#0c0e14] px-2.5 py-1.5 text-xs text-white"
              >
                {SUBTITLE_THEME_OPTIONS.map((th) => (
                  <option key={th.id} value={th.id}>
                    {optLabel(th, lang)}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-[#cbd5e1]">
                {lang === 'uz' ? 'Ekrandagi joylashuvi' : 'Screen Position'}
              </span>
              <select
                value={project.subtitleStyle.position}
                onChange={(e) =>
                  onUpdateSubtitleStyle({ position: e.target.value as SubtitleStyle['position'] })
                }
                className="w-full rounded-lg border border-[#2a2e42] bg-[#0c0e14] px-2.5 py-1.5 text-xs text-white"
              >
                <option value="bottom">
                  {lang === 'uz' ? 'Pastki qism (Qulay joy)' : 'Bottom Safe Zone'}
                </option>
                <option value="center">
                  {lang === 'uz' ? 'Ekran markazida' : 'Center Dramatic'}
                </option>
                <option value="top">
                  {lang === 'uz' ? 'Yuqori qismda' : 'Top Hook'}
                </option>
              </select>
            </label>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-[#cbd5e1]">
                  {lang === 'uz' ? 'Shrift kattaligi' : 'Font Size'}
                </span>
                <span className="font-mono-nums text-[#818cf8]">{project.subtitleStyle.fontSize}px</span>
              </div>
              <input
                type="range"
                min={34}
                max={74}
                value={project.subtitleStyle.fontSize}
                onChange={(e) => onUpdateSubtitleStyle({ fontSize: Number(e.target.value) })}
                className="studio-slider w-full"
              />
            </div>

            <div className="flex items-center gap-4 pt-1 text-xs text-[#cbd5e1]">
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={project.subtitleStyle.showOutline}
                  onChange={(e) => onUpdateSubtitleStyle({ showOutline: e.target.checked })}
                  className="accent-[#6366f1]"
                />
                {lang === 'uz' ? 'Qora hoshiya' : 'Outline'}
              </label>
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={project.subtitleStyle.uppercase}
                  onChange={(e) => onUpdateSubtitleStyle({ uppercase: e.target.checked })}
                  className="accent-[#6366f1]"
                />
                {lang === 'uz' ? 'Bosh harflar' : 'Uppercase'}
              </label>
            </div>
          </div>
        </div>

        {/* Right: Sentence List & Timecode Editor */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1e2230] pb-4">
            <div>
              <h1 className="font-display text-2xl font-bold text-white">
                {lang === 'uz' ? 'Subtitr muharriri' : 'Subtitle Editor'}
              </h1>
              <p className="mt-1 text-xs text-[#94a3b8]">
                {lang === 'uz'
                  ? 'Oʻzbekcha subtitrlar tayyor videoning oʻziga chiroyli va aniq joylashtiriladi.'
                  : 'Uzbek sentence-level subtitles baked directly into the exported MP4 video.'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={autoSplit}
                className="flex items-center gap-1 rounded-lg border border-[#2b2f44] bg-[#141724] px-3 py-1.5 text-xs font-medium text-[#e2e8f0] hover:bg-[#1e2235] whitespace-nowrap shrink-0"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                {lang === 'uz' ? 'Matndan avtomatik moslash' : 'Auto-Sync from Script'}
              </button>
              <button
                type="button"
                onClick={addLine}
                className="flex items-center gap-1 rounded-lg bg-[#4f46e5] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#4338ca] whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                {lang === 'uz' ? 'Qator qoʻshish' : 'Add Line'}
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            {subs.map((sub, idx) => (
              <div
                key={sub.id}
                onClick={() => setSelectedIdx(idx)}
                className={`cursor-pointer rounded-xl border p-3.5 transition-colors ${
                  idx === selectedIdx
                    ? 'border-[#6366f1] bg-[#16192c]'
                    : 'border-[#222536] bg-[#11131b] hover:border-[#323750]'
                }`}
              >
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className="font-mono-nums text-[11px] text-[#818cf8]">#{idx + 1}</span>
                  <input
                    type="number"
                    min={0}
                    max={totalDur}
                    step={0.1}
                    value={sub.startTime}
                    onChange={(e) => updateLine(idx, { startTime: Number(e.target.value) })}
                    className="w-20 rounded border border-[#2a2e42] bg-[#0c0e14] px-2 py-1 font-mono-nums text-xs text-white"
                    aria-label={lang === 'uz' ? 'Boshlanish vaqti' : 'Start time'}
                  />
                  <span className="text-xs text-[#64748b]">—</span>
                  <input
                    type="number"
                    min={0}
                    max={totalDur}
                    step={0.1}
                    value={sub.endTime}
                    onChange={(e) => updateLine(idx, { endTime: Number(e.target.value) })}
                    className="w-20 rounded border border-[#2a2e42] bg-[#0c0e14] px-2 py-1 font-mono-nums text-xs text-white"
                    aria-label={lang === 'uz' ? 'Tugash vaqti' : 'End time'}
                  />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onUpdateSubtitles(subs.filter((_, i) => i !== idx));
                    }}
                    className="ml-auto text-[#94a3b8] hover:text-red-300"
                    aria-label={lang === 'uz' ? 'Subtitrni oʻchirish' : 'Delete subtitle'}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={sub.text}
                  onChange={(e) => updateLine(idx, { text: e.target.value })}
                  className="w-full rounded-lg border border-[#262a3d] bg-[#0c0e14] px-3 py-2 text-sm text-white focus:border-[#6366f1] focus:outline-none"
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

