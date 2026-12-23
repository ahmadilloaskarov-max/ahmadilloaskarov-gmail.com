import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  Clapperboard,
  Clock,
  Download,
  Loader2,
  Mic,
  Music,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Subtitles,
  Upload,
  Users,
  Wand2,
} from 'lucide-react';
import { optDesc, optHint, optLabel, UI_COPY } from '../../data/i18n';
import {
  ANIMATION_OPTIONS,
  BODY_TYPE_OPTIONS,
  CAMERA_PRESETS,
  CHEST_BADGE_OPTIONS,
  createProjectFromTemplate,
  createSubtitleLinesFromScenes,
  DURATION_PRESETS,
  ENEMY_OPTIONS,
  EXPRESSION_OPTIONS,
  formatTimecode,
  getSceneAtTime,
  getTotalDuration,
  HEADGEAR_OPTIONS,
  LOCATION_MODE_OPTIONS,
  MUSIC_MOODS,
  OUTFIT_PATTERN_OPTIONS,
  PRIMARY_CITIES,
  STORY_TEMPLATES,
  SUBTITLE_THEME_OPTIONS,
  TIME_OF_DAY_OPTIONS,
  VFX_OPTIONS,
  VISUAL_STYLE_PRESETS,
  WEATHER_OPTIONS,
} from '../../data/presets';
import {
  AiServiceError,
  generateAndStoreAiNarration,
  generateFullFilmPlan,
  TtsVoiceName,
} from '../../services/aiService';
import { scheduleProceduralMusic, scheduleSfxCue } from '../../services/audioEngine';
import { getAudioBlob, saveAudioBlob } from '../../services/storage';
import {
  AudioConfig,
  BeginnerStep,
  CharacterConfig,
  CityId,
  GraphicsQuality,
  SceneItem,
  StudioLanguage,
  StudioProject,
  StudioSection,
  SubtitleItem,
  SubtitleStyle,
} from '../../types/studio';
import { StudioViewport } from '../StudioViewport';

interface CreateFilmWizardProps {
  project: StudioProject;
  lang: StudioLanguage;
  step: BeginnerStep;
  onChangeStep: (s: BeginnerStep) => void;
  quality: GraphicsQuality;
  onReplaceProject: (p: StudioProject) => void;
  onUpdateProjectMeta: (patch: Partial<StudioProject>) => void;
  onUpdateScene: (idx: number, patch: Partial<SceneItem>) => void;
  onUpdateCastMember: (idx: number, patch: Partial<CharacterConfig>) => void;
  onUpdateAudio: (patch: Partial<AudioConfig>) => void;
  onUpdateSubtitles: (subs: SubtitleItem[]) => void;
  onUpdateSubtitleStyle: (patch: Partial<SubtitleStyle>) => void;
  onNavigate: (s: StudioSection) => void;
}

const STARTER_IDEAS = [
  {
    city: 'sirli' as CityId,
    labelUz: '12 yosh: Qizil sharli yoki Muzli eshik + Mahalla choyxonasi',
    labelEn: 'Age 12: Red Balloon vs Frosted Ice Portals + Courtyard',
    ideaUz: 'Bu shaharda 12 yoshga toʻlganingda ikkita eshikdan birini tanlashing kerak: quvnoq qizil sharlar eshigi yoki qorongʻu muzli eshik. Mahalla bobolari sirli haqiqatni ochib beradi.',
  },
  {
    city: 'vaqt' as CityId,
    labelUz: 'Koʻkrakdagi soat 12: Har yolgʻonda vaqt kamayadi',
    labelEn: 'Chest Clock 12: Every lie costs 1 minute',
    ideaUz: 'Bu shaharda har bir yolgʻon aytgan odamning koʻkragidagi soat 1 daqiqaga kamayadi. Kamronning soati nolga yaqinlashganda u shahar minorasini qutqarishi kerak.',
  },
  {
    city: 'pul' as CityId,
    labelUz: 'Qassob har shanba uyga qizil X chizadi + $12,000 narx',
    labelEn: 'The Butcher marks one house every Saturday + $12,000 tag',
    ideaUz: 'Bu shaharda qassob har shanba tunda bitta uyga qizil X chizadi va $12,000 toʻlay olmagan oilalar haydaladi. Kamron qassobning sirli daftarini topib oladi.',
  },
  {
    city: 'mashhur' as CityId,
    labelUz: 'Mafiya va Politsiya: Koʻcha markazida kutilmagan toʻqnashuv',
    labelEn: 'VIP Convoy & Police: Unexpected boulevard showdown',
    ideaUz: 'Bu shaharda hamma mashhurlar va qora kortejdan qoʻrqadi, lekin oddiy yosh politsiyachi qoidalarni buzib shahar darvozasi oldida ularni toʻxtatadi.',
  },
  {
    city: 'blogger' as CityId,
    labelUz: 'Bloggerlar Shahri: 50K oila ichida 0 obunachili Kamron',
    labelEn: 'Blogger City: 0-subscriber Kamron in a 50K family',
    ideaUz: 'Bu shaharda hamma blogger — oyining ham, buvining ham 50K obunachisi bor. Nol obunachili Kamron esa bitta samimiy video bilan butun shaharni oʻzgartiradi.',
  },
];

const TTS_VOICES: { id: TtsVoiceName; labelUz: string; labelEn: string }[] = [
  { id: 'Puck', labelUz: 'Shoxrux · Tezkor Yosh Hikoyachi', labelEn: 'Puck · Energetic Storyteller' },
  { id: 'Charon', labelUz: 'Temur · Sirli Chuqur Ovoz', labelEn: 'Charon · Deep Mystery Voice' },
  { id: 'Kore', labelUz: 'Madina · Aniq Iliq Ayol Ovozi', labelEn: 'Kore · Warm Clear Voice' },
  { id: 'Fenrir', labelUz: 'Bobur · Keskin Ekshn Ovozi', labelEn: 'Fenrir · Dramatic Action' },
  { id: 'Zephyr', labelUz: 'Sardor · Sokin Kinematografik', labelEn: 'Zephyr · Calm Cinematic' },
];

export const CreateFilmWizard: React.FC<CreateFilmWizardProps> = ({
  project,
  lang,
  step,
  onChangeStep,
  quality,
  onReplaceProject,
  onUpdateProjectMeta,
  onUpdateScene,
  onUpdateCastMember,
  onUpdateAudio,
  onUpdateSubtitles,
  onUpdateSubtitleStyle,
  onNavigate,
}) => {
  const t = UI_COPY[lang];
  const [ideaText, setIdeaText] = useState(
    project.story.mysteryHook || STARTER_IDEAS[0].ideaUz
  );
  const [selectedCity, setSelectedCity] = useState<CityId>(project.cityTheme || 'sirli');
  const [targetDur, setTargetDur] = useState<number>(project.targetDurationSec || 60);
  const [visualStyle, setVisualStyle] = useState<string>(project.visualStylePreset || 'cinematic_uzbek');
  const [generatingPlan, setGeneratingPlan] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const [selectedSceneIdx, setSelectedSceneIdx] = useState(0);
  const [selectedCastIdx, setSelectedCastIdx] = useState(0);
  const [ttsVoice, setTtsVoice] = useState<TtsVoiceName>('Puck');
  const [ttsLoading, setTtsLoading] = useState(false);
  const [ttsStatus, setTtsStatus] = useState<string | null>(null);
  const [ttsError, setTtsError] = useState<string | null>(null);

  // Playback state for integrated preview
  const [playhead, setPlayhead] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number>(0);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioStopRef = useRef<(() => void)[]>([]);
  const narrationUrlRef = useRef<string | null>(null);
  const musicUrlRef = useRef<string | null>(null);

  const totalDur = getTotalDuration(project.scenes);
  const clampedPlayhead = Math.min(playhead, Math.max(0.01, totalDur - 0.01));
  const at = getSceneAtTime(project.scenes, clampedPlayhead);
  const activeScene = project.scenes[Math.min(selectedSceneIdx, project.scenes.length - 1)] || project.scenes[0];

  const previewScene = isPlaying || step === 8 ? at.scene : activeScene;
  const previewLocalTime = isPlaying || step === 8 ? at.localTime : Math.min(1.6, activeScene.duration * 0.45);
  const previewGlobalTime = isPlaying || step === 8 ? clampedPlayhead : previewLocalTime;
  const activeSub =
    project.subtitles.find((s) => previewGlobalTime >= s.startTime && previewGlobalTime <= s.endTime) ||
    project.subtitles[selectedSceneIdx] ||
    null;

  const stopPreviewAudio = () => {
    audioStopRef.current.forEach((fn) => fn());
    audioStopRef.current = [];
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (narrationUrlRef.current) {
      URL.revokeObjectURL(narrationUrlRef.current);
      narrationUrlRef.current = null;
    }
    if (musicUrlRef.current) {
      URL.revokeObjectURL(musicUrlRef.current);
      musicUrlRef.current = null;
    }
  };

  useEffect(() => {
    if (!isPlaying) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      stopPreviewAudio();
      return;
    }

    const startAudio = async () => {
      try {
        const AudioCtx =
          window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        audioCtxRef.current = ctx;

        if (project.audio.narrationFileId) {
          const blob = await getAudioBlob(project.audio.narrationFileId);
          if (blob) {
            const url = URL.createObjectURL(blob);
            narrationUrlRef.current = url;
            const audioEl = new Audio(url);
            audioEl.volume = project.audio.narrationVolume;
            audioEl.currentTime = Math.max(0, clampedPlayhead - project.audio.narrationOffset);
            audioEl.play().catch(() => {});
            audioStopRef.current.push(() => {
              audioEl.pause();
            });
          }
        }

        if (project.audio.customMusicFileId) {
          const mBlob = await getAudioBlob(project.audio.customMusicFileId);
          if (mBlob) {
            const url = URL.createObjectURL(mBlob);
            musicUrlRef.current = url;
            const mEl = new Audio(url);
            mEl.volume = project.audio.musicVolume;
            mEl.currentTime = clampedPlayhead % 120;
            mEl.loop = true;
            mEl.play().catch(() => {});
            audioStopRef.current.push(() => mEl.pause());
          }
        } else if (project.audio.musicMood !== 'none') {
          scheduleProceduralMusic(
            ctx,
            ctx.destination,
            project.audio.musicMood,
            Math.max(1, totalDur - clampedPlayhead),
            project.audio.musicVolume
          );
        }

        project.audio.sfxCues.forEach((cue) => {
          if (cue.time >= clampedPlayhead) {
            scheduleSfxCue(
              ctx,
              ctx.destination,
              cue.type,
              cue.time - clampedPlayhead,
              cue.volume * project.audio.sfxVolume
            );
          }
        });
      } catch {
        // Ignore audio preview restrictions
      }
    };

    startAudio();
    lastFrameRef.current = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastFrameRef.current) / 1000);
      lastFrameRef.current = now;
      setPlayhead((prev) => {
        const next = prev + dt;
        if (next >= totalDur) {
          setIsPlaying(false);
          return totalDur;
        }
        return next;
      });
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      stopPreviewAudio();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying]);

  const handleGenerateFilmWithAi = async () => {
    setAiError(null);
    setGeneratingPlan(true);
    try {
      const generated = await generateFullFilmPlan({
        idea: ideaText,
        cityId: selectedCity,
        durationSec: targetDur,
        visualStyle,
        lang,
      });
      onReplaceProject(generated);
      setSelectedSceneIdx(0);
      setSelectedCastIdx(0);
      onChangeStep(3);
    } catch (err) {
      if (err instanceof AiServiceError) {
        const hint = lang === 'uz' ? err.hintUz : err.hintEn;
        setAiError(`${err.message}${hint ? ` (${hint})` : ''}`);
      } else {
        setAiError(
          lang === 'uz'
            ? 'Sunʼiy intellekt bilan ulanishda xatolik yuz berdi. Qayta urinib koʻring.'
            : err instanceof Error
            ? err.message
            : 'AI generation failed'
        );
      }
    } finally {
      setGeneratingPlan(false);
    }
  };

  const handleLoadBuiltInTemplate = () => {
    const match =
      STORY_TEMPLATES.find((tpl) => tpl.cityTheme === selectedCity) || STORY_TEMPLATES[0];
    const proj = createProjectFromTemplate(match);
    proj.targetDurationSec = targetDur;
    proj.visualStylePreset = visualStyle;
    onReplaceProject(proj);
    setSelectedSceneIdx(0);
    setSelectedCastIdx(0);
    setAiError(null);
    onChangeStep(3);
  };

  const handleGenerateTts = async () => {
    setTtsError(null);
    setTtsStatus(null);
    setTtsLoading(true);
    try {
      const fullScript = project.scenes
        .map((s) => s.narrationText.trim())
        .filter(Boolean)
        .join(' ');
      const res = await generateAndStoreAiNarration({
        text: fullScript,
        voice: ttsVoice,
        lang,
      });
      onUpdateAudio({
        narrationFileId: res.fileId,
        narrationFileName: res.fileName,
        narrationDuration: res.duration,
      });
      setTtsStatus(
        lang === 'uz'
          ? `Tayyor! Ovozli hikoya (${res.duration.toFixed(1)} soniya) saqlandi.`
          : `Ready! "${res.fileName}" (${res.duration.toFixed(1)}s) saved.`
      );
    } catch (err) {
      if (err instanceof AiServiceError) {
        const hint = lang === 'uz' ? err.hintUz : err.hintEn;
        setTtsError(`${err.message}${hint ? ` (${hint})` : ''}`);
      } else {
        setTtsError(
          lang === 'uz'
            ? 'Ovoz yaratishda xatolik yuz berdi. Qayta urinib koʻring.'
            : err instanceof Error
            ? err.message
            : 'TTS failed'
        );
      }
    } finally {
      setTtsLoading(false);
    }
  };

  const handleUploadNarrationFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setTtsError(null);
    const id = `nar-${Date.now()}`;
    await saveAudioBlob(id, file);
    let dur = 15;
    try {
      const ab = await file.arrayBuffer();
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        const decoded = await ctx.decodeAudioData(ab);
        dur = Number(decoded.duration.toFixed(2));
        await ctx.close().catch(() => {});
      }
    } catch {
      // ignore decode estimate
    }
    onUpdateAudio({
      narrationFileId: id,
      narrationFileName: file.name,
      narrationDuration: dur,
    });
    setTtsStatus(`${file.name} (${dur.toFixed(1)}s)`);
  };

  const stepTabs: { id: BeginnerStep; label: string }[] = [
    { id: 1, label: t.beginnerSteps.step1 },
    { id: 2, label: t.beginnerSteps.step2 },
    { id: 3, label: t.beginnerSteps.step3 },
    { id: 4, label: t.beginnerSteps.step4 },
    { id: 5, label: t.beginnerSteps.step5 },
    { id: 6, label: t.beginnerSteps.step6 },
    { id: 7, label: t.beginnerSteps.step7 },
    { id: 8, label: t.beginnerSteps.step8 },
  ];

  const castList = project.castRoster && project.castRoster.length > 0 ? project.castRoster : [project.character];
  const selectedCastMember = castList[Math.min(selectedCastIdx, castList.length - 1)] || project.character;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Horizontal 8-Step Progress Bar */}
      <div className="mb-6 flex items-center gap-2 overflow-x-auto pb-2">
        {stepTabs.map((st) => {
          const active = step === st.id;
          const done = st.id < step;
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => onChangeStep(st.id)}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'border-[#6366f1] bg-[#4f46e5] text-white'
                  : done
                  ? 'border-[#2c3354] bg-[#16192c] text-[#c7d2fe]'
                  : 'border-[#222536] bg-[#11131d] text-[#94a3b8] hover:text-white'
              }`}
            >
              {done && <CheckCircle2 className="h-3.5 w-3.5 text-[#34d399]" />}
              {st.label}
            </button>
          );
        })}
      </div>

      {/* Main Split Grid: Left Controls + Right Live 3D Cinema Viewport */}
      <div className="grid gap-6 lg:grid-cols-[1fr_370px] lg:items-start">
        <section className="rounded-2xl border border-[#1f2336] bg-[#10121c] p-5 sm:p-6">
          {/* STEP 1: Story Idea */}
          {step === 1 && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h1 className="font-display text-xl font-bold text-white sm:text-2xl">
                  {t.wizard.ideaLabel}
                </h1>
                <span className="text-xs font-medium text-[#fbbf24]">
                  {t.wizard.ruleBadge}
                </span>
              </div>

              <textarea
                rows={4}
                value={ideaText}
                onChange={(e) => setIdeaText(e.target.value)}
                placeholder={t.wizard.ideaPlaceholder}
                className="w-full rounded-xl border border-[#2a2f47] bg-[#0b0d15] p-4 text-sm leading-relaxed text-white placeholder-[#64748b] focus:border-[#6366f1] focus:outline-none"
              />

              <div>
                <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#94a3b8]">
                  {t.wizard.quickIdeas}
                </p>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {STARTER_IDEAS.map((item) => (
                    <button
                      key={item.labelUz}
                      type="button"
                      onClick={() => {
                        setIdeaText(item.ideaUz);
                        setSelectedCity(item.city);
                      }}
                      className={`min-h-[44px] rounded-xl border p-3 text-left text-xs font-medium transition-colors ${
                        ideaText === item.ideaUz
                          ? 'border-[#6366f1] bg-[#1a1f3c] text-white'
                          : 'border-[#22263b] bg-[#131624] text-[#cbd5e1] hover:border-[#3b4269]'
                      }`}
                    >
                      {lang === 'uz' ? item.labelUz : item.labelEn}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onChangeStep(2)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#4f46e5] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#4338ca] whitespace-nowrap"
                >
                  {t.wizard.nextStep}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: Style, City & Duration */}
          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-lg font-bold text-white">{t.wizard.worldLabel}</h2>
                <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {PRIMARY_CITIES.map((c) => {
                    const active = selectedCity === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setSelectedCity(c.id)}
                        className={`rounded-xl border p-3.5 text-left transition-colors ${
                          active
                            ? 'border-[#6366f1] bg-[#1a1f3b]'
                            : 'border-[#23273d] bg-[#131623] hover:border-[#3a4066]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-sm font-bold text-white">{c.name}</span>
                          <span
                            className="h-2.5 w-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: c.accentHex }}
                          />
                        </div>
                        <p className="mt-1 text-xs text-[#94a3b8]">
                          {lang === 'uz' ? c.taglineUz : c.tagline}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <h3 className="mb-2.5 flex items-center gap-1.5 text-sm font-semibold text-white">
                    <Clock className="h-4 w-4 text-[#818cf8]" />
                    {t.wizard.durationLabel}
                  </h3>
                  <div className="space-y-2">
                    {DURATION_PRESETS.map((dp) => (
                      <button
                        key={dp.seconds}
                        type="button"
                        onClick={() => setTargetDur(dp.seconds)}
                        className={`flex min-h-[44px] w-full items-center justify-between rounded-xl border px-3.5 text-xs font-semibold transition-colors ${
                          targetDur === dp.seconds
                            ? 'border-[#6366f1] bg-[#1b203d] text-white'
                            : 'border-[#23273d] bg-[#131624] text-[#cbd5e1] hover:border-[#394066]'
                        }`}
                      >
                        <span>{lang === 'uz' ? dp.labelUz : dp.labelEn}</span>
                        <span className="font-mono-nums text-[#94a3b8]">
                          {lang === 'uz' ? dp.scenesHintUz : dp.scenesHint}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="mb-2.5 flex items-center gap-1.5 text-sm font-semibold text-white">
                    <Wand2 className="h-4 w-4 text-[#f59e0b]" />
                    {t.wizard.styleLabel}
                  </h3>
                  <div className="space-y-2">
                    {VISUAL_STYLE_PRESETS.map((vs) => (
                      <button
                        key={vs.id}
                        type="button"
                        onClick={() => setVisualStyle(vs.id)}
                        className={`flex min-h-[44px] w-full items-center justify-between rounded-xl border px-3.5 text-left text-xs font-semibold transition-colors ${
                          visualStyle === vs.id
                            ? 'border-[#f59e0b] bg-[#241e14] text-white'
                            : 'border-[#23273d] bg-[#131624] text-[#cbd5e1] hover:border-[#394066]'
                        }`}
                      >
                        <span>{lang === 'uz' ? vs.labelUz : vs.labelEn}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {aiError && (
                <div className="rounded-xl border border-[#7f1d1d] bg-[#281014] p-4 text-xs text-[#fecaca]">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#f87171]" />
                    <div className="space-y-2">
                      <p>{aiError}</p>
                      <button
                        type="button"
                        onClick={handleLoadBuiltInTemplate}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#f59e0b] px-3 py-1.5 font-semibold text-[#09090d] hover:bg-[#fbbf24]"
                      >
                        {t.wizard.loadTemplateBtn}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onChangeStep(1)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#292e46] bg-[#141726] px-4 text-sm font-medium text-[#e2e8f0]"
                >
                  <ArrowLeft className="h-4 w-4" />
                  {t.wizard.prevStep}
                </button>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleLoadBuiltInTemplate}
                    disabled={generatingPlan}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#2b314d] bg-[#16192a] px-4 text-xs font-semibold text-[#cbd5e1] hover:text-white whitespace-nowrap"
                  >
                    {t.wizard.loadTemplateBtn}
                  </button>

                  <button
                    type="button"
                    onClick={handleGenerateFilmWithAi}
                    disabled={generatingPlan}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#4f46e5] px-5 text-sm font-semibold text-white hover:bg-[#4338ca] disabled:opacity-60 whitespace-nowrap"
                  >
                    {generatingPlan ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        {t.wizard.generatingBtn}
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4" />
                        {t.wizard.generateBtn}
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: Distinct Cast & Story Bible */}
          {step === 3 && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display flex items-center gap-2 text-lg font-bold text-white">
                  <Users className="h-5 w-5 text-[#818cf8]" />
                  {t.wizard.castHeading}
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('cast-worlds')}
                  className="text-xs font-semibold text-[#818cf8] hover:underline"
                >
                  {lang === 'uz' ? 'To‘liq 3D muharrir →' : 'Full 3D Customizer →'}
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-xs font-medium text-[#94a3b8]">
                  {lang === 'uz' ? 'Film sarlavhasi' : 'Film Title'}
                  <input
                    type="text"
                    value={project.title}
                    onChange={(e) => onUpdateProjectMeta({ title: e.target.value })}
                    className="mt-1.5 min-h-[42px] w-full rounded-lg border border-[#282d44] bg-[#0c0e17] px-3 text-sm text-white focus:border-[#6366f1] focus:outline-none"
                  />
                </label>
                <label className="block text-xs font-medium text-[#94a3b8]">
                  {lang === 'uz' ? 'Shahar qonuni' : 'Strange City Law'}
                  <input
                    type="text"
                    value={project.story.cityLaw}
                    onChange={(e) =>
                      onUpdateProjectMeta({ story: { ...project.story, cityLaw: e.target.value } })
                    }
                    className="mt-1.5 min-h-[42px] w-full rounded-lg border border-[#282d44] bg-[#0c0e17] px-3 text-sm text-white focus:border-[#6366f1] focus:outline-none"
                  />
                </label>
              </div>

              <div className="flex flex-wrap gap-2">
                {castList.map((member, idx) => (
                  <button
                    key={member.id || idx}
                    type="button"
                    onClick={() => setSelectedCastIdx(idx)}
                    className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg border px-3 text-xs font-semibold ${
                      selectedCastIdx === idx
                        ? 'border-[#6366f1] bg-[#1b203d] text-white'
                        : 'border-[#252940] bg-[#141726] text-[#cbd5e1]'
                    }`}
                  >
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: member.jacketColor }}
                    />
                    {member.name} ·{' '}
                    {lang === 'uz'
                      ? idx === 0
                        ? 'Bosh qahramon'
                        : member.role === 'elder'
                        ? 'Oqsoqol'
                        : member.role === 'antagonist'
                        ? 'Raqib'
                        : member.role === 'authority'
                        ? 'Nazoratchi'
                        : 'Hamroh'
                      : idx === 0
                      ? 'Hero'
                      : member.role || 'Cast'}
                  </button>
                ))}
              </div>

              <div className="grid gap-3 rounded-xl border border-[#23273d] bg-[#0c0e17] p-4 sm:grid-cols-2">
                <label className="text-xs text-[#94a3b8]">
                  {lang === 'uz' ? 'Ism' : 'Name'}
                  <input
                    type="text"
                    value={selectedCastMember.name}
                    onChange={(e) => onUpdateCastMember(selectedCastIdx, { name: e.target.value })}
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-[#272c42] bg-[#141724] px-2.5 text-sm text-white"
                  />
                </label>
                <label className="text-xs text-[#94a3b8]">
                  {lang === 'uz' ? 'Gavda shakli' : 'Body Proportions'}
                  <select
                    value={selectedCastMember.bodyType || 'hero_athletic'}
                    onChange={(e) =>
                      onUpdateCastMember(selectedCastIdx, { bodyType: e.target.value as CharacterConfig['bodyType'] })
                    }
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-[#272c42] bg-[#141724] px-2.5 text-sm text-white"
                  >
                    {BODY_TYPE_OPTIONS.map((o) => (
                      <option key={o.id} value={o.id}>{optLabel(o, lang)}</option>
                    ))}
                  </select>
                </label>
                <label className="text-xs text-[#94a3b8]">
                  {lang === 'uz' ? 'Bosh kiyim' : 'Headgear'}
                  <select
                    value={selectedCastMember.headgear || 'none'}
                    onChange={(e) =>
                      onUpdateCastMember(selectedCastIdx, { headgear: e.target.value as CharacterConfig['headgear'] })
                    }
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-[#272c42] bg-[#141724] px-2.5 text-sm text-white"
                  >
                    {HEADGEAR_OPTIONS.map((o) => (
                      <option key={o.id} value={o.id}>{optLabel(o, lang)}</option>
                    ))}
                  </select>
                </label>
                <label className="text-xs text-[#94a3b8]">
                  {lang === 'uz' ? 'Kiyim naqshi' : 'Outfit Pattern'}
                  <select
                    value={selectedCastMember.outfitPattern || 'solid'}
                    onChange={(e) =>
                      onUpdateCastMember(selectedCastIdx, { outfitPattern: e.target.value as CharacterConfig['outfitPattern'] })
                    }
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-[#272c42] bg-[#141724] px-2.5 text-sm text-white"
                  >
                    {OUTFIT_PATTERN_OPTIONS.map((o) => (
                      <option key={o.id} value={o.id}>{optLabel(o, lang)}</option>
                    ))}
                  </select>
                </label>
                <label className="text-xs text-[#94a3b8]">
                  {lang === 'uz' ? 'Koʻkrak belgisi (12 / Tezlik / 50K)' : 'Chest Story Badge'}
                  <select
                    value={selectedCastMember.chestBadge || 'none'}
                    onChange={(e) =>
                      onUpdateCastMember(selectedCastIdx, { chestBadge: e.target.value as CharacterConfig['chestBadge'] })
                    }
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-[#272c42] bg-[#141724] px-2.5 text-sm text-white"
                  >
                    {CHEST_BADGE_OPTIONS.map((o) => (
                      <option key={o.id} value={o.id}>{optLabel(o, lang)}</option>
                    ))}
                  </select>
                </label>
                <label className="text-xs text-[#94a3b8]">
                  {lang === 'uz' ? 'Asosiy kiyim rangi' : 'Jacket Color'}
                  <div className="mt-1 flex items-center gap-2">
                    <input
                      type="color"
                      value={selectedCastMember.jacketColor}
                      onChange={(e) =>
                        onUpdateCastMember(selectedCastIdx, { jacketColor: e.target.value })
                      }
                      className="h-10 w-12 cursor-pointer rounded border border-[#272c42] bg-transparent"
                    />
                    <span className="font-mono-nums text-xs text-[#cbd5e1]">{selectedCastMember.jacketColor}</span>
                  </div>
                </label>
              </div>

              <div className="flex justify-between pt-2">
                <button
                  type="button"
                  onClick={() => onChangeStep(2)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#292e46] bg-[#141726] px-4 text-sm font-medium text-[#e2e8f0]"
                >
                  <ArrowLeft className="h-4 w-4" />
                  {t.wizard.prevStep}
                </button>
                <button
                  type="button"
                  onClick={() => onChangeStep(4)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#4f46e5] px-5 text-sm font-semibold text-white hover:bg-[#4338ca]"
                >
                  {t.wizard.nextStep}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: Scene Plan & Narration */}
          {step === 4 && (
            <div className="space-y-4">
              <h2 className="font-display flex items-center gap-2 text-lg font-bold text-white">
                <Clapperboard className="h-5 w-5 text-[#818cf8]" />
                {t.wizard.scenesHeading}
              </h2>

              <div className="max-h-[420px] space-y-3 overflow-y-auto pr-1">
                {project.scenes.map((sc, idx) => (
                  <div
                    key={sc.id}
                    onClick={() => setSelectedSceneIdx(idx)}
                    className={`cursor-pointer rounded-xl border p-3.5 transition-colors ${
                      selectedSceneIdx === idx
                        ? 'border-[#6366f1] bg-[#171b34]'
                        : 'border-[#22263b] bg-[#0c0e17] hover:border-[#373d5e]'
                    }`}
                  >
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <input
                        type="text"
                        value={sc.title}
                        onChange={(e) => onUpdateScene(idx, { title: e.target.value })}
                        className="min-w-0 flex-1 bg-transparent text-sm font-bold text-white focus:outline-none"
                      />
                      <span className="font-mono-nums text-xs text-[#94a3b8]">
                        {sc.duration.toFixed(1)} {lang === 'uz' ? 'soniya' : 's'} ·{' '}
                        {optLabel(
                          LOCATION_MODE_OPTIONS.find((l) => l.id === (sc.locationMode || 'exterior')) ||
                            LOCATION_MODE_OPTIONS[0],
                          lang
                        )}
                      </span>
                    </div>
                    <textarea
                      rows={2}
                      value={sc.narrationText}
                      onChange={(e) => onUpdateScene(idx, { narrationText: e.target.value })}
                      className="w-full rounded-lg border border-[#25293e] bg-[#121523] p-2.5 text-xs leading-relaxed text-[#e2e8f0] focus:border-[#6366f1] focus:outline-none"
                    />
                  </div>
                ))}
              </div>

              <div className="flex justify-between pt-2">
                <button
                  type="button"
                  onClick={() => onChangeStep(3)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#292e46] bg-[#141726] px-4 text-sm font-medium text-[#e2e8f0]"
                >
                  <ArrowLeft className="h-4 w-4" />
                  {t.wizard.prevStep}
                </button>
                <button
                  type="button"
                  onClick={() => onChangeStep(5)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#4f46e5] px-5 text-sm font-semibold text-white hover:bg-[#4338ca]"
                >
                  {t.wizard.nextStep}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 5: 3D Stage & Cameras */}
          {step === 5 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display flex items-center gap-2 text-lg font-bold text-white">
                  <Camera className="h-5 w-5 text-[#818cf8]" />
                  {t.wizard.stageHeading}
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('scene-studio')}
                  className="text-xs font-semibold text-[#818cf8] hover:underline"
                >
                  {lang === 'uz' ? 'Pro sahna studiyasi →' : 'Open Pro Scene Studio →'}
                </button>
              </div>

              <div className="flex gap-2 overflow-x-auto pb-1">
                {project.scenes.map((sc, idx) => (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => setSelectedSceneIdx(idx)}
                    className={`min-h-[38px] rounded-lg border px-3 text-xs font-semibold whitespace-nowrap shrink-0 ${
                      selectedSceneIdx === idx
                        ? 'border-[#6366f1] bg-[#4f46e5] text-white'
                        : 'border-[#25293e] bg-[#131624] text-[#cbd5e1]'
                    }`}
                  >
                    #{idx + 1} · {sc.title.slice(0, 18)}
                  </button>
                ))}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-xs text-[#94a3b8]">
                  {t.common.location}
                  <select
                    value={activeScene.locationMode || 'exterior'}
                    onChange={(e) =>
                      onUpdateScene(selectedSceneIdx, {
                        locationMode: e.target.value as SceneItem['locationMode'],
                      })
                    }
                    className="mt-1 min-h-[42px] w-full rounded-lg border border-[#272c42] bg-[#0c0e17] px-3 text-sm text-white"
                  >
                    {LOCATION_MODE_OPTIONS.map((o) => (
                      <option key={o.id} value={o.id}>{optLabel(o, lang)}</option>
                    ))}
                  </select>
                </label>

                <label className="text-xs text-[#94a3b8]">
                  {t.common.camera}
                  <select
                    value={activeScene.cameraPreset}
                    onChange={(e) =>
                      onUpdateScene(selectedSceneIdx, {
                        cameraPreset: e.target.value as SceneItem['cameraPreset'],
                      })
                    }
                    className="mt-1 min-h-[42px] w-full rounded-lg border border-[#272c42] bg-[#0c0e17] px-3 text-sm text-white"
                  >
                    {CAMERA_PRESETS.map((o) => (
                      <option key={o.id} value={o.id}>{optLabel(o, lang)}</option>
                    ))}
                  </select>
                </label>

                <label className="text-xs text-[#94a3b8]">
                  {t.common.animation}
                  <select
                    value={activeScene.animation}
                    onChange={(e) =>
                      onUpdateScene(selectedSceneIdx, {
                        animation: e.target.value as SceneItem['animation'],
                      })
                    }
                    className="mt-1 min-h-[42px] w-full rounded-lg border border-[#272c42] bg-[#0c0e17] px-3 text-sm text-white"
                  >
                    {ANIMATION_OPTIONS.map((o) => (
                      <option key={o.id} value={o.id}>{optLabel(o, lang)}</option>
                    ))}
                  </select>
                </label>

                <label className="text-xs text-[#94a3b8]">
                  {t.common.expression}
                  <select
                    value={activeScene.expression}
                    onChange={(e) =>
                      onUpdateScene(selectedSceneIdx, {
                        expression: e.target.value as SceneItem['expression'],
                      })
                    }
                    className="mt-1 min-h-[42px] w-full rounded-lg border border-[#272c42] bg-[#0c0e17] px-3 text-sm text-white"
                  >
                    {EXPRESSION_OPTIONS.map((o) => (
                      <option key={o.id} value={o.id}>{optLabel(o, lang)}</option>
                    ))}
                  </select>
                </label>

                <label className="text-xs text-[#94a3b8]">
                  {t.common.timeOfDay}
                  <select
                    value={activeScene.timeOfDay}
                    onChange={(e) =>
                      onUpdateScene(selectedSceneIdx, {
                        timeOfDay: e.target.value as SceneItem['timeOfDay'],
                      })
                    }
                    className="mt-1 min-h-[42px] w-full rounded-lg border border-[#272c42] bg-[#0c0e17] px-3 text-sm text-white"
                  >
                    {TIME_OF_DAY_OPTIONS.map((o) => (
                      <option key={o.id} value={o.id}>{optLabel(o, lang)}</option>
                    ))}
                  </select>
                </label>

                <label className="text-xs text-[#94a3b8]">
                  {t.common.weather}
                  <select
                    value={activeScene.weather}
                    onChange={(e) =>
                      onUpdateScene(selectedSceneIdx, {
                        weather: e.target.value as SceneItem['weather'],
                      })
                    }
                    className="mt-1 min-h-[42px] w-full rounded-lg border border-[#272c42] bg-[#0c0e17] px-3 text-sm text-white"
                  >
                    {WEATHER_OPTIONS.map((o) => (
                      <option key={o.id} value={o.id}>{optLabel(o, lang)}</option>
                    ))}
                  </select>
                </label>

                <label className="text-xs text-[#94a3b8]">
                  {lang === 'uz' ? 'Maxsus effektlar' : 'Visual Effects'}
                  <select
                    value={activeScene.vfxEffect || 'none'}
                    onChange={(e) =>
                      onUpdateScene(selectedSceneIdx, {
                        vfxEffect: e.target.value as SceneItem['vfxEffect'],
                      })
                    }
                    className="mt-1 min-h-[42px] w-full rounded-lg border border-[#272c42] bg-[#0c0e17] px-3 text-sm text-white"
                  >
                    {VFX_OPTIONS.map((o) => (
                      <option key={o.id} value={o.id}>{optLabel(o, lang)}</option>
                    ))}
                  </select>
                </label>

                <label className="text-xs text-[#94a3b8]">
                  {lang === 'uz' ? '3D Raqib / Maxluq' : 'Monster / Guardian'}
                  <select
                    value={activeScene.enemyType}
                    onChange={(e) =>
                      onUpdateScene(selectedSceneIdx, {
                        enemyType: e.target.value as SceneItem['enemyType'],
                      })
                    }
                    className="mt-1 min-h-[42px] w-full rounded-lg border border-[#272c42] bg-[#0c0e17] px-3 text-sm text-white"
                  >
                    {ENEMY_OPTIONS.map((o) => (
                      <option key={o.id} value={o.id}>{optLabel(o, lang)}</option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="block text-xs text-[#94a3b8]">
                {lang === 'uz' ? 'Qahramon ustidagi yozuv (masalan: $12,000 yoki TEZLIK 10)' : 'Floating 3D Overhead Tag (e.g. $12,000 or SPEED 10)'}
                <input
                  type="text"
                  value={activeScene.hudPriceOrTag || ''}
                  onChange={(e) => onUpdateScene(selectedSceneIdx, { hudPriceOrTag: e.target.value })}
                  placeholder="$12,000"
                  className="mt-1 min-h-[42px] w-full rounded-lg border border-[#272c42] bg-[#0c0e17] px-3 text-sm text-white"
                />
              </label>

              <div className="flex justify-between pt-2">
                <button
                  type="button"
                  onClick={() => onChangeStep(4)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#292e46] bg-[#141726] px-4 text-sm font-medium text-[#e2e8f0]"
                >
                  <ArrowLeft className="h-4 w-4" />
                  {t.wizard.prevStep}
                </button>
                <button
                  type="button"
                  onClick={() => onChangeStep(6)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#4f46e5] px-5 text-sm font-semibold text-white hover:bg-[#4338ca]"
                >
                  {t.wizard.nextStep}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 6: Audio, AI TTS & ElevenLabs MP3 Upload */}
          {step === 6 && (
            <div className="space-y-5">
              <h2 className="font-display flex items-center gap-2 text-lg font-bold text-white">
                <Mic className="h-5 w-5 text-[#818cf8]" />
                {t.wizard.audioHeading}
              </h2>

              <div className="rounded-xl border border-[#242942] bg-[#0c0e17] p-4 space-y-4">
                <div className="flex flex-wrap items-end gap-3">
                  <label className="min-w-[200px] flex-1 text-xs text-[#94a3b8]">
                    {t.wizard.ttsVoiceLabel}
                    <select
                      value={ttsVoice}
                      onChange={(e) => setTtsVoice(e.target.value as TtsVoiceName)}
                      className="mt-1 min-h-[42px] w-full rounded-lg border border-[#272c42] bg-[#141724] px-3 text-sm text-white"
                    >
                      {TTS_VOICES.map((v) => (
                        <option key={v.id} value={v.id}>
                          {lang === 'uz' ? v.labelUz : v.labelEn}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    type="button"
                    onClick={handleGenerateTts}
                    disabled={ttsLoading}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#4f46e5] px-4 text-xs font-semibold text-white hover:bg-[#4338ca] disabled:opacity-50"
                  >
                    {ttsLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        {t.wizard.ttsGeneratingBtn}
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4" />
                        {t.wizard.ttsGenerateBtn}
                      </>
                    )}
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-3 border-t border-[#1e2236] pt-3">
                  <label className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl border border-[#2d3352] bg-[#161a2c] px-4 text-xs font-semibold text-[#e2e8f0] hover:border-[#6366f1]">
                    <Upload className="h-4 w-4 text-[#818cf8]" />
                    {t.wizard.uploadVoiceBtn}
                    <input
                      type="file"
                      accept="audio/*"
                      onChange={handleUploadNarrationFile}
                      className="hidden"
                    />
                  </label>

                  {project.audio.narrationFileName && (
                    <span className="text-xs font-medium text-[#34d399]">
                      {project.audio.narrationFileName} · {project.audio.narrationDuration.toFixed(1)}s
                    </span>
                  )}
                </div>

                {ttsStatus && <p className="text-xs text-[#34d399]">{ttsStatus}</p>}
                {ttsError && <p className="text-xs text-[#fca5a5]">{ttsError}</p>}
              </div>

              <div>
                <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#94a3b8]">
                  <Music className="h-3.5 w-3.5" />
                  {lang === 'uz' ? 'Fon musiqasi kayfiyati' : 'Background Music Mood'}
                </h3>
                <div className="grid gap-2 sm:grid-cols-3">
                  {MUSIC_MOODS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onUpdateAudio({ musicMood: m.id })}
                      className={`min-h-[44px] rounded-xl border p-2.5 text-left text-xs ${
                        project.audio.musicMood === m.id
                          ? 'border-[#6366f1] bg-[#1a1f3c] text-white'
                          : 'border-[#22263b] bg-[#131624] text-[#cbd5e1]'
                      }`}
                    >
                      <p className="font-semibold">{optLabel(m, lang)}</p>
                      <p className="mt-0.5 text-[11px] text-[#94a3b8]">{optDesc(m, lang)}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-between pt-2">
                <button
                  type="button"
                  onClick={() => onChangeStep(5)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#292e46] bg-[#141726] px-4 text-sm font-medium text-[#e2e8f0]"
                >
                  <ArrowLeft className="h-4 w-4" />
                  {t.wizard.prevStep}
                </button>
                <button
                  type="button"
                  onClick={() => onChangeStep(7)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#4f46e5] px-5 text-sm font-semibold text-white hover:bg-[#4338ca]"
                >
                  {t.wizard.nextStep}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 7: Viral Subtitles */}
          {step === 7 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display flex items-center gap-2 text-lg font-bold text-white">
                  <Subtitles className="h-5 w-5 text-[#818cf8]" />
                  {t.wizard.subtitlesHeading}
                </h2>
                <button
                  type="button"
                  onClick={() => onUpdateSubtitles(createSubtitleLinesFromScenes(project.scenes))}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#313863] bg-[#191d36] px-3 text-xs font-semibold text-white hover:bg-[#22284a]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  {t.wizard.autoSubBtn}
                </button>
              </div>

              <div className="grid gap-2 sm:grid-cols-3">
                {SUBTITLE_THEME_OPTIONS.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => onUpdateSubtitleStyle({ theme: st.id })}
                    className={`min-h-[44px] rounded-xl border p-2.5 text-left text-xs ${
                      project.subtitleStyle.theme === st.id
                        ? 'border-[#6366f1] bg-[#1a1f3c] text-white'
                        : 'border-[#22263b] bg-[#131624] text-[#cbd5e1]'
                    }`}
                  >
                    <p className="font-semibold">{optLabel(st, lang)}</p>
                    <p className="mt-0.5 text-[11px] text-[#94a3b8]">{optHint(st, lang)}</p>
                  </button>
                ))}
              </div>

              <div className="max-h-[280px] space-y-2 overflow-y-auto pr-1">
                {project.subtitles.map((sub, idx) => (
                  <div
                    key={sub.id}
                    className="flex flex-wrap items-center gap-2 rounded-lg border border-[#22263b] bg-[#0c0e17] p-2.5"
                  >
                    <span className="font-mono-nums w-24 shrink-0 text-[11px] text-[#94a3b8]">
                      {sub.startTime.toFixed(1)}s–{sub.endTime.toFixed(1)}s
                    </span>
                    <input
                      type="text"
                      value={sub.text}
                      onChange={(e) => {
                        const next = project.subtitles.map((item, i) =>
                          i === idx ? { ...item, text: e.target.value } : item
                        );
                        onUpdateSubtitles(next);
                      }}
                      className="min-h-[36px] min-w-0 flex-1 rounded border border-[#272c42] bg-[#141724] px-2.5 text-xs text-white"
                    />
                  </div>
                ))}
              </div>

              <div className="flex justify-between pt-2">
                <button
                  type="button"
                  onClick={() => onChangeStep(6)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#292e46] bg-[#141726] px-4 text-sm font-medium text-[#e2e8f0]"
                >
                  <ArrowLeft className="h-4 w-4" />
                  {t.wizard.prevStep}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPlayhead(0);
                    onChangeStep(8);
                  }}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#4f46e5] px-5 text-sm font-semibold text-white hover:bg-[#4338ca]"
                >
                  {t.wizard.nextStep}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 8: Full Preview & Real MP4 Export Launch */}
          {step === 8 && (
            <div className="space-y-5">
              <h2 className="font-display flex items-center gap-2 text-xl font-bold text-white">
                <Download className="h-5 w-5 text-[#34d399]" />
                {t.wizard.exportHeading}
              </h2>

              <div className="grid gap-3 rounded-xl border border-[#23273d] bg-[#0c0e17] p-4 sm:grid-cols-3">
                <div>
                  <p className="text-[11px] uppercase text-[#94a3b8]">{t.common.scenes}</p>
                  <p className="font-display mt-1 text-lg font-bold text-white">{project.scenes.length}</p>
                </div>
                <div>
                  <p className="text-[11px] uppercase text-[#94a3b8]">{lang === 'uz' ? 'Umumiy vaqt' : 'Total Length'}</p>
                  <p className="font-mono-nums mt-1 text-lg font-bold text-white">
                    {totalDur.toFixed(1)} {lang === 'uz' ? 'soniya' : 's'}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] uppercase text-[#94a3b8]">{lang === 'uz' ? 'Ovozli hikoya' : 'Narration'}</p>
                  <p className="mt-1 truncate text-sm font-semibold text-[#34d399]">
                    {project.audio.narrationFileName || (lang === 'uz' ? 'Musiqa va subtitr tayyor' : 'Music + Subtitles')}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    if (playhead >= totalDur - 0.05) setPlayhead(0);
                    setIsPlaying((v) => !v);
                  }}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#2f3554] bg-[#161a2d] px-4 text-sm font-semibold text-white"
                >
                  {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  {isPlaying ? t.common.pause : t.common.play}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setPlayhead(0);
                  }}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#292e46] bg-[#131624] px-4 text-sm font-medium text-[#cbd5e1]"
                >
                  <RotateCcw className="h-4 w-4" />
                  {t.common.restart}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    onNavigate('export-center');
                  }}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#059669] px-5 text-sm font-bold text-white hover:bg-[#047857]"
                >
                  <Download className="h-4 w-4" />
                  {t.wizard.exportMp4Btn}
                </button>
              </div>

              <div className="flex justify-between pt-2">
                <button
                  type="button"
                  onClick={() => onChangeStep(7)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#292e46] bg-[#141726] px-4 text-sm font-medium text-[#e2e8f0]"
                >
                  <ArrowLeft className="h-4 w-4" />
                  {t.wizard.prevStep}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('timeline')}
                  className="text-xs font-semibold text-[#818cf8] hover:underline"
                >
                  {lang === 'uz' ? 'Taymlayn muharririda ko‘rish →' : 'Open Full Timeline →'}
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Right Sticky 9:16 3D Cinema Monitor */}
        <aside className="space-y-3 lg:sticky lg:top-20">
          <StudioViewport
            scene={previewScene}
            localTime={previewLocalTime}
            globalTime={previewGlobalTime}
            character={project.character}
            castRoster={project.castRoster}
            subtitle={activeSub}
            subtitleStyle={project.subtitleStyle}
            showSubtitles
            showVignette
            showLevelBanners
            isPlaying={isPlaying}
            allowOrbit
            quality={quality}
            maxWidthClass="max-w-[330px]"
            allowPerfMonitor={false}
          />
          <div className="mx-auto flex max-w-[330px] items-center justify-between gap-2 rounded-xl border border-[#1f2336] bg-[#10121c] px-3 py-2.5">
            <button
              type="button"
              onClick={() => {
                if (playhead >= totalDur - 0.05) setPlayhead(0);
                setIsPlaying((v) => !v);
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#4f46e5] px-3 text-xs font-semibold text-white"
            >
              {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {isPlaying ? t.common.pause : t.common.play}
            </button>
            <span className="font-mono-nums text-xs text-[#94a3b8]">
              {formatTimecode(previewGlobalTime)} / {formatTimecode(totalDur)}
            </span>
          </div>
        </aside>
      </div>
    </div>
  );
};
