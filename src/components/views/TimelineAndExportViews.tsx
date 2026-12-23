import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Download,
  Film,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Square,
  Trash2,
} from 'lucide-react';
import { optLabel } from '../../data/i18n';
import {
  ANIMATION_OPTIONS,
  CITIES,
  formatTimecode,
  getSceneAtTime,
  getTotalDuration,
  MUSIC_MOODS,
} from '../../data/presets';
import { scheduleProceduralMusic, scheduleSfxCue } from '../../services/audioEngine';
import { exportProjectVideo } from '../../services/exportEngine';
import { getAudioBlob } from '../../services/storage';
import {
  ExportCapabilities,
  ExportProgress,
  ExportSettings,
  GraphicsQuality,
  SceneItem,
  StudioLanguage,
  StudioProject,
  StudioSection,
} from '../../types/studio';
import { StudioViewport } from '../StudioViewport';

interface TimelineViewProps {
  project: StudioProject;
  quality: GraphicsQuality;
  lang?: StudioLanguage;
  onMoveScene: (from: number, to: number) => void;
  onUpdateScene: (idx: number, patch: Partial<SceneItem>) => void;
  onDeleteScene: (idx: number) => void;
  onSyncSubtitlesInPlace: () => void;
  onNavigate: (s: StudioSection) => void;
}

export const TimelineView: React.FC<TimelineViewProps> = ({
  project,
  quality,
  lang = 'uz',
  onMoveScene,
  onUpdateScene,
  onDeleteScene,
  onSyncSubtitlesInPlace,
  onNavigate,
}) => {
  const totalDur = getTotalDuration(project.scenes);
  const [playhead, setPlayhead] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const narrationTimerRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const firedSfxRef = useRef<Set<string>>(new Set());

  const stopAllAudio = () => {
    if (narrationTimerRef.current !== null) {
      window.clearTimeout(narrationTimerRef.current);
      narrationTimerRef.current = null;
    }
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current.src = '';
      audioElRef.current = null;
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
  };

  useEffect(() => {
    return () => stopAllAudio();
  }, []);

  useEffect(() => {
    if (!isPlaying) {
      stopAllAudio();
      return;
    }

    let alive = true;
    firedSfxRef.current = new Set();

    // Always open AudioContext during playback so SFX cues play even when musicMood === 'none'
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;

      if (project.audio.customMusicFileId && project.audio.musicVolume > 0.01) {
        getAudioBlob(project.audio.customMusicFileId).then(async (blob) => {
          if (!alive || !blob || !audioCtxRef.current) return;
          try {
            const buf = await audioCtxRef.current.decodeAudioData(await blob.arrayBuffer());
            if (!alive || !audioCtxRef.current) return;
            const src = audioCtxRef.current.createBufferSource();
            src.buffer = buf;
            src.loop = true;
            const g = audioCtxRef.current.createGain();
            g.gain.value = project.audio.musicVolume;
            src.connect(g);
            g.connect(audioCtxRef.current.destination);
            src.start(0, buf.duration > 0 ? playhead % buf.duration : 0);
          } catch {
            if (alive && audioCtxRef.current && project.audio.musicMood !== 'none') {
              scheduleProceduralMusic(
                audioCtxRef.current,
                audioCtxRef.current.destination,
                project.audio.musicMood,
                Math.max(1, totalDur - playhead),
                project.audio.musicVolume
              );
            }
          }
        });
      } else if (project.audio.musicMood !== 'none' && project.audio.musicVolume > 0.01) {
        scheduleProceduralMusic(
          ctx,
          ctx.destination,
          project.audio.musicMood,
          Math.max(1, totalDur - playhead),
          project.audio.musicVolume
        );
      }
    }

    // Start uploaded narration synced cleanly to playhead + narrationOffset
    if (project.audio.narrationFileId && project.audio.narrationVolume > 0.01) {
      getAudioBlob(project.audio.narrationFileId).then((blob) => {
        if (!alive || !blob) return;
        const url = URL.createObjectURL(blob);
        audioUrlRef.current = url;
        const el = new Audio(url);
        el.volume = Math.min(1, project.audio.narrationVolume);
        audioElRef.current = el;

        const delaySec = project.audio.narrationOffset - playhead;
        if (delaySec > 0.03) {
          el.currentTime = 0;
          narrationTimerRef.current = window.setTimeout(() => {
            if (alive) el.play().catch(() => {});
          }, Math.round(delaySec * 1000));
        } else {
          el.currentTime = Math.max(0, playhead - project.audio.narrationOffset);
          el.play().catch(() => {});
        }
      });
    }

    let last = performance.now();
    let raf = 0;
    const step = (now: number) => {
      if (!alive) return;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      setPlayhead((prev) => {
        const next = prev + dt;
        for (const cue of project.audio.sfxCues) {
          if (cue.time >= prev && cue.time <= next && !firedSfxRef.current.has(cue.id)) {
            firedSfxRef.current.add(cue.id);
            if (audioCtxRef.current && project.audio.sfxVolume > 0.001) {
              scheduleSfxCue(
                audioCtxRef.current,
                audioCtxRef.current.destination,
                cue.type,
                audioCtxRef.current.currentTime,
                cue.volume * project.audio.sfxVolume
              );
            }
          }
        }
        if (next >= totalDur) {
          setIsPlaying(false);
          return 0;
        }
        return next;
      });
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      stopAllAudio();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying]);

  const active = getSceneAtTime(project.scenes, playhead);
  const activeSub =
    project.subtitles.find((s) => playhead >= s.startTime && playhead <= s.endTime) || null;
  const safeSelected = Math.min(selectedIdx, Math.max(0, project.scenes.length - 1));
  const selectedScene = project.scenes[safeSelected];
  const subtitlesOutOfSync =
    project.subtitles.some((s) => s.endTime > totalDur + 0.2) ||
    Math.abs((project.subtitles[project.subtitles.length - 1]?.endTime ?? 0) - totalDur) > 0.6;
  const musicMoodMeta = MUSIC_MOODS.find((m) => m.id === project.audio.musicMood);

  return (
    <div className="mx-auto max-w-7xl space-y-5 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">
            {lang === 'uz' ? 'Video taymlayn' : 'Video Timeline'}
          </h1>
          <p className="font-mono-nums text-xs text-[#94a3b8]">
            {formatTimecode(playhead)} / {formatTimecode(totalDur)} · {project.scenes.length}{' '}
            {lang === 'uz' ? 'ta sahna' : 'scenes'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            className="flex items-center gap-1.5 rounded-lg bg-[#4f46e5] px-4 py-2 text-xs font-semibold text-white hover:bg-[#4338ca] whitespace-nowrap shrink-0"
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {isPlaying
              ? lang === 'uz'
                ? 'Toʻxtatish'
                : 'Pause'
              : lang === 'uz'
              ? 'Ijro etish'
              : 'Play'}
          </button>
          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              setPlayhead(0);
            }}
            className="flex items-center gap-1 rounded-lg border border-[#2b2f44] bg-[#141724] px-3 py-2 text-xs font-medium text-[#e2e8f0] hover:bg-[#1e2235] whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {lang === 'uz' ? 'Boshidan' : 'Restart'}
          </button>
          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              setPlayhead(0);
              setTimeout(() => setIsPlaying(true), 20);
            }}
            className="rounded-lg border border-[#2b2f44] bg-[#141724] px-3 py-2 text-xs font-medium text-[#e2e8f0] hover:bg-[#1e2235] whitespace-nowrap shrink-0"
          >
            {lang === 'uz' ? 'Toʻliq koʻrish' : 'Preview Full'}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('export-center')}
            className="flex items-center gap-1.5 rounded-lg bg-[#7c3aed] px-4 py-2 text-xs font-semibold text-white hover:bg-[#6d28d9] whitespace-nowrap shrink-0"
          >
            <Film className="h-3.5 w-3.5" />
            {lang === 'uz' ? 'Video yuklab olish' : 'Export Video'}
          </button>
        </div>
      </div>

      {subtitlesOutOfSync && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/35 bg-amber-950/25 px-4 py-2.5 text-xs text-amber-200">
          <span>
            {lang === 'uz'
              ? 'Sahnalar tartibi yoki vaqti oʻzgardi — subtitrlarni yangi vaqtga moslab oling.'
              : 'Scene order or durations changed — subtitles no longer match total episode timing.'}
          </span>
          <button
            type="button"
            onClick={onSyncSubtitlesInPlace}
            className="flex items-center gap-1.5 rounded-md border border-amber-400/40 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-100 hover:bg-amber-500/25 whitespace-nowrap shrink-0"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {lang === 'uz' ? 'Subtitrlarni moslash' : 'Resync Subtitles to Timeline'}
          </button>
        </div>
      )}

      {/* Top Stage: 9:16 Preview + Selected Scene Quick Inspector */}
      <div className="grid gap-6 lg:grid-cols-[310px_1fr] items-start">
        <StudioViewport
          scene={active.scene}
          localTime={active.localTime}
          globalTime={playhead}
          character={project.character}
          castRoster={project.castRoster}
          subtitle={activeSub}
          subtitleStyle={project.subtitleStyle}
          isPlaying={isPlaying}
          quality={quality}
          lang={lang}
          allowPerfMonitor={true}
          allowOrbit={false}
          maxWidthClass="max-w-[290px]"
        />

        <div className="space-y-4">
          {/* Playhead Scrubber */}
          <div className="rounded-xl border border-[#222536] bg-[#11131b] p-4 space-y-3">
            <div className="flex items-center justify-between text-xs text-[#94a3b8]">
              <span>{lang === 'uz' ? 'Umumiy vaqt chizigʻi' : 'Master Playhead'}</span>
              <span className="font-mono-nums text-white">{active.scene.title}</span>
            </div>
            <input
              type="range"
              min={0}
              max={totalDur}
              step={0.05}
              value={playhead}
              onChange={(e) => {
                setIsPlaying(false);
                setPlayhead(Number(e.target.value));
              }}
              className="studio-slider w-full"
            />
          </div>

          {/* Multi-Track Visual Timeline */}
          <div className="rounded-xl border border-[#222536] bg-[#11131b] p-4 space-y-4 overflow-x-auto">
            {/* Scenes Track */}
            <div className="space-y-1.5 min-w-[540px]">
              <span className="text-[11px] font-medium text-[#94a3b8]">
                {lang === 'uz' ? 'Sahnalar qatori' : 'Scenes Track'}
              </span>
              <div className="flex h-16 w-full gap-1.5 rounded-lg bg-[#0a0c12] p-1.5">
                {project.scenes.map((sc, idx) => {
                  const pct = (sc.duration / Math.max(1, totalDur)) * 100;
                  const city = CITIES.find((c) => c.id === sc.cityId);
                  const isActive = idx === active.index;
                  const isSelected = idx === safeSelected;
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => {
                        setSelectedIdx(idx);
                        let acc = 0;
                        for (let k = 0; k < idx; k++) acc += project.scenes[k].duration;
                        setIsPlaying(false);
                        setPlayhead(acc + 0.1);
                      }}
                      style={{
                        width: `${Math.max(10, pct)}%`,
                        borderColor: isSelected ? '#818cf8' : isActive ? '#a855f7' : '#262a3d',
                      }}
                      className="flex flex-col justify-between overflow-hidden rounded-md border bg-[#151828] px-2 py-1.5 text-left transition-colors"
                    >
                      <span className="truncate text-[11px] font-semibold text-white">{sc.title}</span>
                      <span className="font-mono-nums truncate text-[10px] text-[#94a3b8]">
                        {sc.duration} {lang === 'uz' ? 'soniya' : 's'} · {city?.name || city?.id}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Subtitles Track */}
            <div className="space-y-1.5 min-w-[540px]">
              <span className="text-[11px] font-medium text-[#94a3b8]">
                {lang === 'uz' ? 'Subtitrlar qatori (Oʻzbekcha)' : 'Subtitles Track (Uzbek)'}
              </span>
              <div className="relative h-8 w-full rounded-lg bg-[#0a0c12]">
                {project.subtitles.map((sub) => {
                  const left = (sub.startTime / Math.max(1, totalDur)) * 100;
                  const width = Math.max(2, ((sub.endTime - sub.startTime) / Math.max(1, totalDur)) * 100);
                  return (
                    <div
                      key={sub.id}
                      title={sub.text}
                      style={{ left: `${left}%`, width: `${Math.min(100 - left, width)}%` }}
                      className="absolute top-1 bottom-1 truncate rounded bg-[#312e81]/80 px-1.5 text-[10px] leading-6 text-[#e0e7ff] border border-[#4f46e5]/50"
                    >
                      {sub.text}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Audio Track */}
            <div className="space-y-1.5 min-w-[540px]">
              <span className="text-[11px] font-medium text-[#94a3b8]">
                {lang === 'uz' ? 'Ovoz va musiqa qatori' : 'Audio & SFX Track'}
              </span>
              <div className="relative flex h-9 w-full items-center rounded-lg bg-[#0a0c12] px-3 text-[11px] text-[#94a3b8]">
                <span className="truncate">
                  {project.audio.narrationFileName
                    ? lang === 'uz'
                      ? `Ovoz: ${project.audio.narrationFileName} (+${project.audio.narrationOffset} soniya)`
                      : `Narration: ${project.audio.narrationFileName} (+${project.audio.narrationOffset}s)`
                    : lang === 'uz'
                    ? 'Hali ovoz qoʻshilmagan'
                    : 'No narration uploaded yet'}
                  {' · '}
                  {lang === 'uz' ? 'Musiqa:' : 'Music:'}{' '}
                  {project.audio.customMusicFileName
                    ? project.audio.customMusicFileName
                    : musicMoodMeta
                    ? optLabel(musicMoodMeta, lang)
                    : project.audio.musicMood}
                  {' · '}
                  {project.audio.sfxCues.length}{' '}
                  {lang === 'uz' ? 'ta tovush effekti' : 'SFX cues'}
                </span>
                {project.audio.sfxCues.map((c) => {
                  const left = (c.time / Math.max(1, totalDur)) * 100;
                  return (
                    <div
                      key={c.id}
                      style={{ left: `${Math.min(98, left)}%` }}
                      className="absolute bottom-0 top-0 w-0.5 bg-[#f59e0b]"
                      title={`${c.time} ${lang === 'uz' ? 'soniya' : 's'}`}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          {/* Selected Scene Reorder & Quick Edit */}
          {selectedScene && (
            <div className="rounded-xl border border-[#222536] bg-[#11131b] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-sm font-semibold text-white">
                  {lang === 'uz' ? 'Tanlangan sahna:' : 'Selected:'} {selectedScene.title}
                </h2>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={safeSelected === 0}
                    onClick={() => {
                      onMoveScene(safeSelected, safeSelected - 1);
                      setSelectedIdx(safeSelected - 1);
                    }}
                    className="rounded border border-[#2b2f44] p-2 text-[#cbd5e1] disabled:opacity-40 hover:bg-[#1d2134]"
                    aria-label={lang === 'uz' ? 'Sahnani oldinga surish' : 'Move scene earlier'}
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={safeSelected === project.scenes.length - 1}
                    onClick={() => {
                      onMoveScene(safeSelected, safeSelected + 1);
                      setSelectedIdx(safeSelected + 1);
                    }}
                    className="rounded border border-[#2b2f44] p-2 text-[#cbd5e1] disabled:opacity-40 hover:bg-[#1d2134]"
                    aria-label={lang === 'uz' ? 'Sahnani keyinga surish' : 'Move scene later'}
                  >
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  {project.scenes.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteScene(safeSelected)}
                      className="rounded border border-[#2b2f44] p-2 text-[#94a3b8] hover:text-red-300"
                      aria-label={lang === 'uz' ? 'Tanlangan sahnani oʻchirish' : 'Delete selected scene'}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <label className="space-y-1">
                  <span className="text-[11px] text-[#8b93ab]">
                    {lang === 'uz' ? 'Davomiyligi (soniya)' : 'Duration (sec)'}
                  </span>
                  <input
                    type="number"
                    min={2}
                    max={20}
                    step={0.5}
                    value={selectedScene.duration}
                    onChange={(e) =>
                      onUpdateScene(safeSelected, { duration: Math.max(2, Number(e.target.value)) })
                    }
                    className="w-full rounded-lg border border-[#2a2e42] bg-[#0c0e14] px-2.5 py-2 font-mono-nums text-xs text-white"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] text-[#8b93ab]">
                    {lang === 'uz' ? 'Shaharni almashtirish' : 'Replace City'}
                  </span>
                  <select
                    value={selectedScene.cityId}
                    onChange={(e) =>
                      onUpdateScene(safeSelected, { cityId: e.target.value as SceneItem['cityId'] })
                    }
                    className="w-full rounded-lg border border-[#2a2e42] bg-[#0c0e14] px-2.5 py-2 text-xs text-white"
                  >
                    {CITIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] text-[#8b93ab]">
                    {lang === 'uz' ? 'Harakat' : 'Animation'}
                  </span>
                  <select
                    value={selectedScene.animation}
                    onChange={(e) =>
                      onUpdateScene(safeSelected, {
                        animation: e.target.value as SceneItem['animation'],
                      })
                    }
                    className="w-full rounded-lg border border-[#2a2e42] bg-[#0c0e14] px-2.5 py-2 text-xs text-white"
                  >
                    {ANIMATION_OPTIONS.map((a) => (
                      <option key={a.id} value={a.id}>
                        {optLabel(a, lang)}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface ExportCenterViewProps {
  project: StudioProject;
  quality: GraphicsQuality;
  capabilities: ExportCapabilities | null;
  lang?: StudioLanguage;
}

export const ExportCenterView: React.FC<ExportCenterViewProps> = ({
  project,
  quality,
  capabilities,
  lang = 'uz',
}) => {
  const totalDur = getTotalDuration(project.scenes);
  const [settings, setSettings] = useState<ExportSettings>({
    resolution: '1080x1920',
    fps: 30,
    videoBitrateMbps: 6,
    includeAudio: true,
    includeSubtitles: true,
    includeVignette: true,
    includeLevelBanners: true,
    graphicsQuality: quality,
  });

  const [progress, setProgress] = useState<ExportProgress>({
    phase: 'idle',
    percent: 0,
    currentFrame: 0,
    totalFrames: Math.round(totalDur * 30),
    currentSceneTitle: '',
    elapsedSec: 0,
    etaSec: 0,
    message: '',
    outputUrl: null,
    outputSizeBytes: 0,
    outputFormat: null,
    outputMime: null,
    outputFileName: null,
    verified: false,
    verificationSummary: null,
  });

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const isBusy =
    progress.phase === 'preparing' ||
    progress.phase === 'audio' ||
    progress.phase === 'rendering' ||
    progress.phase === 'muxing' ||
    progress.phase === 'verifying';

  const startExport = async () => {
    if (!capabilities || isBusy) return;
    if (progress.outputUrl) {
      URL.revokeObjectURL(progress.outputUrl);
    }
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    try {
      const result = await exportProjectVideo(
        project,
        settings,
        capabilities,
        (p) => setProgress(p),
        ctrl.signal,
        lang
      );
      setProgress(result);
    } catch (err) {
      if (ctrl.signal.aborted) {
        setProgress((prev) => ({
          ...prev,
          phase: 'cancelled',
          message:
            lang === 'uz'
              ? 'Video yaratish foydalanuvchi tomonidan bekor qilindi.'
              : 'Export cancelled by user.',
        }));
      } else {
        setProgress((prev) => ({
          ...prev,
          phase: 'error',
          message:
            err instanceof Error
              ? err.message
              : lang === 'uz'
              ? 'Video yaratishda xatolik yuz berdi.'
              : 'Export failed.',
        }));
      }
    } finally {
      abortRef.current = null;
    }
  };

  const cancelExport = () => {
    abortRef.current?.abort();
  };

  const formatBytes = (b: number) => {
    if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
    return `${(b / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="border-b border-[#1e2230] pb-5">
        <h1 className="font-display text-2xl font-bold text-white">
          {lang === 'uz' ? 'Video yaratish va yuklab olish' : 'Export Center'}
        </h1>
        <p className="mt-1 text-sm text-[#94a3b8]">
          {lang === 'uz'
            ? 'Tayyor hikoya, ovoz, musiqa va subtitrlarni bitta sifatli MP4 videoga birlashtirib yuklab oling.'
            : 'Deterministic frame-by-frame rendering producing genuine MP4 (H.264 / AVC + AAC) verified before download.'}
        </p>
      </div>

      {/* Device Readiness Card */}
      <section className="rounded-xl border border-[#222536] bg-[#11131b] p-5 space-y-3">
        <h2 className="font-display text-sm font-semibold text-white">
          {lang === 'uz' ? 'Qurilma tayyorgarligi' : 'Browser Codec Diagnostics'}
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
          <div className="rounded-lg bg-[#0c0e14] p-3">
            <p className="text-[#8b93ab]">
              {lang === 'uz' ? 'Video formati' : 'Container Mode'}
            </p>
            <p className="mt-1 font-semibold text-white">
              {capabilities?.recommendedMode === 'mp4_webcodecs'
                ? lang === 'uz'
                  ? 'Haqiqiy MP4'
                  : 'Real MP4'
                : capabilities?.recommendedMode === 'webm_fallback'
                ? lang === 'uz'
                  ? 'WebM video'
                  : 'Real WebM'
                : lang === 'uz'
                ? 'Qoʻllab-quvvatlanmaydi'
                : 'Unsupported'}
            </p>
          </div>
          <div className="rounded-lg bg-[#0c0e14] p-3">
            <p className="text-[#8b93ab]">
              {lang === 'uz' ? 'Tasvir sifati' : 'H.264 / AVC'}
            </p>
            <p className="mt-1 font-mono-nums text-white">
              {lang === 'uz'
                ? capabilities?.h264Supported
                  ? 'Tayyor'
                  : 'Mavjud emas'
                : capabilities?.h264Supported
                ? capabilities.h264CodecString
                : 'Unavailable'}
            </p>
          </div>
          <div className="rounded-lg bg-[#0c0e14] p-3">
            <p className="text-[#8b93ab]">
              {lang === 'uz' ? 'Ovoz yozish' : 'AAC Audio'}
            </p>
            <p className="mt-1 font-mono-nums text-white">
              {lang === 'uz'
                ? capabilities?.aacSupported
                  ? 'Tayyor'
                  : 'Mavjud emas'
                : capabilities?.aacSupported
                ? 'mp4a.40.2'
                : 'Unavailable'}
            </p>
          </div>
          <div className="rounded-lg bg-[#0c0e14] p-3">
            <p className="text-[#8b93ab]">
              {lang === 'uz' ? 'Jami kadrlar' : 'Total Frames'}
            </p>
            <p className="mt-1 font-mono-nums text-white">
              {lang === 'uz'
                ? `${Math.round(totalDur * 30)} ta kadr`
                : `${Math.round(totalDur * 30)} @ 30fps`}
            </p>
          </div>
        </div>

        {capabilities && capabilities.notes.length > 0 && (
          <ul className="space-y-1 pt-1 text-xs text-amber-200">
            {capabilities.notes.map((n, i) => (
              <li key={i} className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{n}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Export Settings */}
      <section className="rounded-xl border border-[#222536] bg-[#11131b] p-5 space-y-5">
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="space-y-1.5">
            <span className="text-xs font-medium text-[#cbd5e1]">
              {lang === 'uz' ? 'Video oʻlchami (Tik 9:16)' : 'Resolution (9:16 Vertical)'}
            </span>
            <select
              value={settings.resolution}
              disabled={isBusy}
              onChange={(e) =>
                setSettings((s) => ({
                  ...s,
                  resolution: e.target.value as ExportSettings['resolution'],
                }))
              }
              className="w-full rounded-lg border border-[#2a2e42] bg-[#0c0e14] px-3 py-2 text-sm text-white"
            >
              <option value="1080x1920">
                {lang === 'uz' ? '1080 × 1920 (Yuqori aniqlik)' : '1080 × 1920 (Full HD 9:16)'}
              </option>
              <option value="720x1280">
                {lang === 'uz' ? '720 × 1280 (Telefonlarda tez)' : '720 × 1280 (Fast Android Mobile)'}
              </option>
            </select>
          </label>

          <label className="space-y-1.5">
            <span className="text-xs font-medium text-[#cbd5e1]">
              {lang === 'uz' ? 'Tasvir tiniqligi' : '3D Render Quality'}
            </span>
            <select
              value={settings.graphicsQuality || 'high'}
              disabled={isBusy}
              onChange={(e) =>
                setSettings((s) => ({
                  ...s,
                  graphicsQuality: e.target.value as ExportSettings['graphicsQuality'],
                }))
              }
              className="w-full rounded-lg border border-[#2a2e42] bg-[#0c0e14] px-3 py-2 text-sm text-white"
            >
              <option value="low">
                {lang === 'uz' ? 'Tezkor (kuchsiz telefonlar uchun)' : 'Low (Low-memory phones)'}
              </option>
              <option value="medium">
                {lang === 'uz' ? 'Oʻrtacha (muvozanatli)' : 'Medium (Balanced)'}
              </option>
              <option value="high">
                {lang === 'uz' ? 'Yuqori (toʻliq kino sifati)' : 'High (Full cinematic)'}
              </option>
            </select>
          </label>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="font-medium text-[#cbd5e1]">
                {lang === 'uz' ? 'Sifat darajasi' : 'Video Bitrate'}
              </span>
              <span className="font-mono-nums text-[#818cf8]">
                {lang === 'uz' ? `${settings.videoBitrateMbps} / 12` : `${settings.videoBitrateMbps} Mbps`}
              </span>
            </div>
            <input
              type="range"
              min={3}
              max={12}
              step={1}
              disabled={isBusy}
              value={settings.videoBitrateMbps}
              onChange={(e) =>
                setSettings((s) => ({ ...s, videoBitrateMbps: Number(e.target.value) }))
              }
              className="studio-slider mt-3 w-full"
            />
          </div>
        </div>

        {totalDur >= 180 && settings.resolution === '1080x1920' && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-500/35 bg-amber-950/20 px-4 py-2.5 text-xs text-amber-200">
            <span>
              {lang === 'uz'
                ? `Uzun video (${formatTimecode(totalDur)}) — telefonlarda tez va xatosiz saqlash uchun 720 × 1280 oʻlchami tavsiya etiladi.`
                : `Long film (${formatTimecode(totalDur)}) — 720 × 1280 is recommended on Android phones to keep encoding fast and low-memory.`}
            </span>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => setSettings((s) => ({ ...s, resolution: '720x1280' }))}
              className="rounded-md bg-amber-500/20 px-3 py-1.5 font-semibold text-amber-100 hover:bg-amber-500/30 whitespace-nowrap shrink-0"
            >
              {lang === 'uz' ? '720 × 1280 ga oʻtish' : 'Switch to 720 × 1280'}
            </button>
          </div>
        )}

        <div className="flex flex-wrap gap-5 text-xs text-[#cbd5e1]">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={settings.includeAudio}
              disabled={isBusy}
              onChange={(e) => setSettings((s) => ({ ...s, includeAudio: e.target.checked }))}
              className="accent-[#6366f1]"
            />
            {lang === 'uz'
              ? 'Ovozni qoʻshish (hikoya + musiqa + effektlar)'
              : 'Include Audio (Narration + Music + SFX)'}
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={settings.includeSubtitles}
              disabled={isBusy}
              onChange={(e) => setSettings((s) => ({ ...s, includeSubtitles: e.target.checked }))}
              className="accent-[#6366f1]"
            />
            {lang === 'uz' ? 'Oʻzbekcha subtitrlarni yozib qoʻyish' : 'Burn-in Uzbek Subtitles'}
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={settings.includeVignette}
              disabled={isBusy}
              onChange={(e) => setSettings((s) => ({ ...s, includeVignette: e.target.checked }))}
              className="accent-[#6366f1]"
            />
            {lang === 'uz' ? 'Kino qora ramkasi' : 'Cinematic Vignette'}
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={settings.includeLevelBanners}
              disabled={isBusy}
              onChange={(e) =>
                setSettings((s) => ({ ...s, includeLevelBanners: e.target.checked }))
              }
              className="accent-[#6366f1]"
            />
            {lang === 'uz' ? 'Daraja oshishi yozuvlari' : 'RPG Level Banners'}
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-[#202436] pt-4">
          {!isBusy ? (
            <button
              type="button"
              disabled={!capabilities || capabilities.recommendedMode === 'unsupported'}
              onClick={startExport}
              className="flex items-center gap-2 rounded-lg bg-[#4f46e5] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#4338ca] disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Film className="h-4 w-4" />
              {capabilities?.recommendedMode === 'webm_fallback'
                ? lang === 'uz'
                  ? `Video tayyorlash (${settings.resolution})`
                  : `Export ${settings.resolution} WebM`
                : lang === 'uz'
                ? `MP4 video tayyorlash (${settings.resolution})`
                : `Export ${settings.resolution} MP4`}
            </button>
          ) : (
            <button
              type="button"
              onClick={cancelExport}
              className="flex items-center gap-2 rounded-lg border border-red-500/50 bg-red-950/30 px-5 py-2.5 text-sm font-semibold text-red-200 hover:bg-red-950/50 whitespace-nowrap shrink-0"
            >
              <Square className="h-3.5 w-3.5" />
              {lang === 'uz' ? 'Bekor qilish' : 'Cancel Export'}
            </button>
          )}
          <span className="font-mono-nums text-xs text-[#8b93ab]">
            {project.scenes.length} {lang === 'uz' ? 'ta sahna' : 'scenes'} · {formatTimecode(totalDur)}
          </span>
        </div>
      </section>

      {/* Progress & Verified Download Output */}
      {progress.phase !== 'idle' && (
        <section className="rounded-xl border border-[#222536] bg-[#11131b] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              {progress.phase === 'done' && <CheckCircle2 className="h-4 w-4 text-emerald-400" />}
              {progress.phase === 'error' && <AlertCircle className="h-4 w-4 text-red-400" />}
              <span>
                {progress.phase === 'done'
                  ? lang === 'uz'
                    ? 'Video tayyor!'
                    : 'Export Completed'
                  : progress.phase === 'verifying'
                  ? lang === 'uz'
                    ? 'Tayyor video tekshirilmoqda'
                    : 'Verifying Output File'
                  : progress.phase === 'error'
                  ? lang === 'uz'
                    ? 'Video yaratishda xatolik'
                    : 'Export Failed'
                  : progress.phase === 'cancelled'
                  ? lang === 'uz'
                    ? 'Bekor qilindi'
                    : 'Export Cancelled'
                  : lang === 'uz'
                  ? 'Video tayyorlanmoqda'
                  : 'Rendering Video'}
              </span>
            </div>
            <span className="font-mono-nums text-xs text-[#818cf8]">
              {progress.percent}%
              {isBusy && progress.etaSec > 0
                ? lang === 'uz'
                  ? ` · Qolgan vaqt: ~${Math.ceil(progress.etaSec)} soniya`
                  : ` · ETA ${Math.ceil(progress.etaSec)}s`
                : ''}
            </span>
          </div>

          <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#1e2233]">
            <div
              className={`h-full rounded-full transition-all ${
                progress.phase === 'error'
                  ? 'bg-red-500'
                  : progress.phase === 'done'
                  ? 'bg-emerald-500'
                  : 'bg-gradient-to-r from-[#4f46e5] to-[#a855f7]'
              }`}
              style={{ width: `${progress.percent}%` }}
            />
          </div>

          <p className="font-mono-nums text-xs text-[#94a3b8]">
            {progress.message}
            {progress.currentSceneTitle && isBusy ? ` · ${progress.currentSceneTitle}` : ''}
          </p>

          {progress.phase === 'done' && progress.outputUrl && progress.outputFileName && (
            <div className="grid gap-5 border-t border-[#202436] pt-4 sm:grid-cols-[220px_1fr] items-center">
              <video
                src={progress.outputUrl}
                controls
                playsInline
                className="aspect-[9/16] w-full max-w-[220px] rounded-lg border border-[#2b2f44] bg-black"
              />
              <div className="space-y-3">
                <div>
                  <p className="text-sm font-semibold text-white">{progress.outputFileName}</p>
                  <p className="font-mono-nums text-xs text-[#8b93ab]">
                    {lang === 'uz'
                      ? `Format: ${progress.outputFormat?.toUpperCase()} · Hajmi: ${formatBytes(progress.outputSizeBytes)} · Vaqt: ${progress.elapsedSec.toFixed(1)} soniya`
                      : `Format: ${progress.outputFormat?.toUpperCase()} · Size: ${formatBytes(progress.outputSizeBytes)} · Elapsed: ${progress.elapsedSec.toFixed(1)}s`}
                  </p>
                  {progress.verified && progress.verificationSummary && (
                    <p className="mt-1.5 flex items-center gap-1.5 text-xs text-emerald-300">
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                      <span>{progress.verificationSummary}</span>
                    </p>
                  )}
                </div>
                <a
                  href={progress.outputUrl}
                  download={progress.outputFileName}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 whitespace-nowrap shrink-0"
                >
                  <Download className="h-4 w-4" />
                  {lang === 'uz'
                    ? `${progress.outputFormat?.toUpperCase()} videoni yuklab olish`
                    : `Download ${progress.outputFormat?.toUpperCase()}`}
                </a>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
};

