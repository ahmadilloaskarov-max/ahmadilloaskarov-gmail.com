import React, { useEffect, useRef, useState } from 'react';
import { Activity, RotateCcw } from 'lucide-react';
import {
  compositeCinematicFrame,
  createStudioSceneController,
  isSoftwareWebGL,
  RenderStats,
  StudioSceneController,
} from '../engine/sceneEngine';
import {
  CharacterConfig,
  GraphicsQuality,
  SceneItem,
  StudioLanguage,
  SubtitleItem,
  SubtitleStyle,
} from '../types/studio';

interface StudioViewportProps {
  scene: SceneItem;
  localTime: number;
  globalTime: number;
  character: CharacterConfig;
  castRoster?: CharacterConfig[];
  subtitle?: SubtitleItem | null;
  subtitleStyle?: SubtitleStyle;
  showSubtitles?: boolean;
  showVignette?: boolean;
  showLevelBanners?: boolean;
  isPlaying?: boolean;
  allowOrbit?: boolean;
  quality?: GraphicsQuality;
  aspectClass?: string;
  maxWidthClass?: string;
  allowPerfMonitor?: boolean;
  lang?: StudioLanguage;
  onOrbitChange?: () => void;
}

export const StudioViewport: React.FC<StudioViewportProps> = ({
  scene,
  localTime,
  globalTime,
  character,
  castRoster,
  subtitle = null,
  subtitleStyle = { position: 'bottom', theme: 'frosted_gold', fontSize: 54, showOutline: true, uppercase: false },
  showSubtitles = true,
  showVignette = true,
  showLevelBanners = true,
  isPlaying = false,
  allowOrbit = true,
  quality = 'medium',
  aspectClass = 'aspect-[9/16]',
  maxWidthClass = 'max-w-[340px]',
  allowPerfMonitor = false,
  lang = 'uz',
}) => {
  const displayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const controllerRef = useRef<StudioSceneController | null>(null);
  const propsRef = useRef({
    scene,
    localTime,
    globalTime,
    character,
    castRoster,
    subtitle,
    subtitleStyle,
    showSubtitles,
    showVignette,
    showLevelBanners,
    isPlaying,
  });
  propsRef.current = {
    scene,
    localTime,
    globalTime,
    character,
    castRoster,
    subtitle,
    subtitleStyle,
    showSubtitles,
    showVignette,
    showLevelBanners,
    isPlaying,
  };

  const orbitRef = useRef<{ azimuth: number; polar: number; distance: number } | null>(null);
  const dragRef = useRef<{ active: boolean; x: number; y: number; az: number; pol: number }>({
    active: false,
    x: 0,
    y: 0,
    az: 0.25,
    pol: 1.32,
  });
  const [hasManualOrbit, setHasManualOrbit] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [showPerf, setShowPerf] = useState(false);
  const [perfStats, setPerfStats] = useState<(RenderStats & { fps: number }) | null>(null);
  const showPerfRef = useRef(false);
  showPerfRef.current = showPerf;

  const fpsCounterRef = useRef({ frames: 0, lastStamp: performance.now(), fps: 0 });
  const renderOnce = useRef<() => void>(() => {});

  useEffect(() => {
    const display = displayCanvasRef.current;
    if (!display) return;

    const w = 540;
    const h = 960;
    display.width = w;
    display.height = h;
    const ctx = display.getContext('2d');
    if (!ctx) return;

    let ctrl: StudioSceneController | null = null;
    try {
      ctrl = createStudioSceneController({
        width: w,
        height: h,
        preserveDrawingBuffer: true,
        quality,
      });
      ctrl.setSize(w, h, 1);
      controllerRef.current = ctrl;
    } catch {
      setContextLost(true);
      return;
    }

    const onLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onRestored = () => {
      setContextLost(false);
    };
    ctrl.canvas.addEventListener('webglcontextlost', onLost);
    ctrl.canvas.addEventListener('webglcontextrestored', onRestored);

    const draw = () => {
      if (!controllerRef.current) return;
      const p = propsRef.current;
      controllerRef.current.renderFrame(
        p.scene,
        p.localTime,
        p.globalTime,
        p.character,
        orbitRef.current,
        p.castRoster
      );
      compositeCinematicFrame(ctx, controllerRef.current.canvas, w, h, {
        scene: p.scene,
        localTime: p.localTime,
        subtitle: p.subtitle,
        subtitleStyle: p.subtitleStyle,
        includeSubtitles: p.showSubtitles,
        includeVignette: p.showVignette,
        includeLevelBanners: p.showLevelBanners,
        heroLevel: p.scene.heroLevelOverride ?? p.character.level,
      });

      const counter = fpsCounterRef.current;
      counter.frames += 1;
      const now = performance.now();
      if (now - counter.lastStamp >= 500) {
        counter.fps = Math.round((counter.frames * 1000) / Math.max(1, now - counter.lastStamp));
        counter.frames = 0;
        counter.lastStamp = now;
        if (showPerfRef.current && controllerRef.current) {
          setPerfStats({ ...controllerRef.current.getStats(), fps: counter.fps });
        }
      }
    };

    renderOnce.current = draw;
    draw();

    return () => {
      ctrl?.canvas.removeEventListener('webglcontextlost', onLost);
      ctrl?.canvas.removeEventListener('webglcontextrestored', onRestored);
      ctrl?.dispose();
      controllerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    controllerRef.current?.setQuality(quality);
    renderOnce.current();
    if (showPerf && controllerRef.current) {
      setPerfStats({ ...controllerRef.current.getStats(), fps: fpsCounterRef.current.fps });
    }
  }, [quality, showPerf]);

  // Render on-demand whenever props update (paused scrubbing, edits, or playing frames)
  useEffect(() => {
    if (isSoftwareWebGL() && isPlaying) {
      // Slightly throttle software WebGL redraws during rapid playback
      const now = performance.now();
      const counter = fpsCounterRef.current;
      if (now - counter.lastStamp < 90) return;
    }
    renderOnce.current();
  }, [scene, localTime, globalTime, character, castRoster, subtitle, subtitleStyle, showSubtitles, showVignette, showLevelBanners, isPlaying]);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (!allowOrbit) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const cur = orbitRef.current || { azimuth: 0.25, polar: 1.32, distance: 10.5 };
    dragRef.current = { active: true, x: e.clientX, y: e.clientY, az: cur.azimuth, pol: cur.polar };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!allowOrbit || !dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    const azimuth = dragRef.current.az - dx * 0.008;
    const polar = Math.max(0.45, Math.min(1.52, dragRef.current.pol - dy * 0.007));
    orbitRef.current = {
      azimuth,
      polar,
      distance: orbitRef.current?.distance ?? 10.5,
    };
    setHasManualOrbit(true);
    renderOnce.current();
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const resetCamera = () => {
    orbitRef.current = null;
    setHasManualOrbit(false);
    renderOnce.current();
  };

  return (
    <div className={`relative mx-auto w-full ${maxWidthClass}`}>
      <div
        className={`relative w-full overflow-hidden rounded-xl border border-[#242736] bg-[#05060b] shadow-2xl ${aspectClass}`}
      >
        {contextLost ? (
          <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center">
            <p className="font-display text-sm font-semibold text-[#e2e8f0]">
              {lang === 'uz' ? '3D koʻrinish vaqtincha toʻxtadi' : '3D view interrupted'}
            </p>
            <p className="mt-1 text-xs text-[#94a3b8]">
              {lang === 'uz'
                ? 'Sahifani yangilang yoki grafika sifatini Tezkor darajasiga tushiring.'
                : 'Reload or switch graphics quality to Low to restore the 3D scene viewport.'}
            </p>
          </div>
        ) : (
          <canvas
            ref={displayCanvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className={`h-full w-full object-cover ${allowOrbit ? 'cursor-grab active:cursor-grabbing' : ''}`}
            style={{ touchAction: allowOrbit ? 'none' : 'auto' }}
          />
        )}

        {allowPerfMonitor && (
          <button
            type="button"
            onClick={() => setShowPerf((v) => !v)}
            className={`absolute left-3 top-3 flex items-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
              showPerf
                ? 'border-[#6366f1] bg-[#1b1f38]/90 text-white'
                : 'border-[#2e3247] bg-[#0d0e16]/85 text-[#cbd5e1] hover:bg-[#1a1d2d]'
            }`}
            title={lang === 'uz' ? 'Tezlik koʻrsatkichini koʻrish' : 'Toggle performance monitor'}
          >
            <Activity className="h-3.5 w-3.5" />
            {lang === 'uz' ? 'Holat' : 'Stats'}
          </button>
        )}

        {hasManualOrbit && (
          <button
            type="button"
            onClick={resetCamera}
            className="absolute right-3 top-3 flex items-center gap-1.5 rounded-lg bg-[#0d0e16]/90 px-2.5 py-1.5 text-xs font-medium text-[#e2e8f0] border border-[#2e3247] hover:bg-[#1a1d2d] transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {lang === 'uz' ? 'Kamerani tiklash' : 'Reset Camera'}
          </button>
        )}

        {showPerf && perfStats && (
          <div className="pointer-events-none absolute left-3 top-12 rounded-lg border border-[#2b2f44] bg-[#090b12]/90 px-2.5 py-2 font-mono-nums text-[10px] leading-4 text-[#cbd5e1]">
            <p>
              {lang === 'uz' ? 'Tezlik' : 'FPS'}: {perfStats.fps} · {perfStats.renderMs.toFixed(1)} ms
            </p>
            <p>
              {lang === 'uz' ? 'Chizishlar' : 'Calls'}: {perfStats.drawCalls} · {perfStats.triangles.toLocaleString()}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
