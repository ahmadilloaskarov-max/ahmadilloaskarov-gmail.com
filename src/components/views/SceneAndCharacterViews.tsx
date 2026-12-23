import React, { useEffect, useState } from 'react';
import { Pause, Play, Plus, RotateCcw, Sparkles, Trash2 } from 'lucide-react';
import { optHint, optLabel } from '../../data/i18n';
import {
  ABILITIES,
  ACCESSORY_OPTIONS,
  ANIMATION_OPTIONS,
  BODY_TYPE_OPTIONS,
  CAMERA_PRESETS,
  CHEST_BADGE_OPTIONS,
  CITIES,
  DEFAULT_CHARACTER,
  ENEMY_OPTIONS,
  EXPRESSION_OPTIONS,
  FACE_PRESET_OPTIONS,
  GRAPHICS_OPTIONS,
  HAIR_STYLE_OPTIONS,
  HEADGEAR_OPTIONS,
  LOCATION_MODE_OPTIONS,
  OUTFIT_PATTERN_OPTIONS,
  OUTFIT_STYLE_OPTIONS,
  SECONDARY_ANIM_OPTIONS,
  SECONDARY_CAST_OPTIONS,
  TIME_OF_DAY_OPTIONS,
  VFX_OPTIONS,
  WALK_STYLE_OPTIONS,
  WEATHER_OPTIONS,
} from '../../data/presets';
import {
  AbilityId,
  AccessoryType,
  BodyType,
  CharacterConfig,
  ChestBadgeType,
  FacePreset,
  GraphicsQuality,
  HairStyle,
  HeadgearType,
  LocationMode,
  OutfitPattern,
  OutfitStyle,
  SceneItem,
  SceneTransition,
  SecondaryAnimation,
  SecondaryCastId,
  StudioLanguage,
  StudioProject,
  VfxType,
  WalkStyle,
} from '../../types/studio';
import { StudioViewport } from '../StudioViewport';

interface SceneStudioViewProps {
  project: StudioProject;
  selectedSceneIndex: number;
  quality: GraphicsQuality;
  lang?: StudioLanguage;
  onChangeQuality: (q: GraphicsQuality) => void;
  onSelectSceneIndex: (idx: number) => void;
  onUpdateScene: (idx: number, patch: Partial<SceneItem>) => void;
  onAddScene: () => void;
  onDeleteScene: (idx: number) => void;
}

export const SceneStudioView: React.FC<SceneStudioViewProps> = ({
  project,
  selectedSceneIndex,
  quality,
  lang = 'uz',
  onChangeQuality,
  onSelectSceneIndex,
  onUpdateScene,
  onAddScene,
  onDeleteScene,
}) => {
  const safeIdx = Math.min(selectedSceneIndex, Math.max(0, project.scenes.length - 1));
  const scene = project.scenes[safeIdx];
  const [isPlaying, setIsPlaying] = useState(true);
  const [localTime, setLocalTime] = useState(0);

  useEffect(() => {
    setLocalTime(0);
  }, [safeIdx]);

  useEffect(() => {
    if (!isPlaying) return;
    let last = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      setLocalTime((prev) => {
        const next = prev + dt;
        return next >= scene.duration ? 0 : next;
      });
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying, scene.duration]);

  // Estimate matching subtitle for this scene
  let sceneStart = 0;
  for (let i = 0; i < safeIdx; i++) sceneStart += project.scenes[i].duration;
  const globalTime = sceneStart + localTime;
  const activeSub =
    project.subtitles.find((s) => globalTime >= s.startTime && globalTime <= s.endTime) || null;

  const activeSecondaryMeta = SECONDARY_CAST_OPTIONS.find(
    (c) => c.id === (scene.secondaryCast || 'none')
  );

  return (
    <div className="mx-auto max-w-7xl p-4 sm:p-6">
      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        {/* Left: Live 9:16 3D Viewport */}
        <div className="space-y-4">
          <StudioViewport
            scene={scene}
            localTime={localTime}
            globalTime={globalTime}
            character={project.character}
            castRoster={project.castRoster}
            subtitle={activeSub}
            subtitleStyle={project.subtitleStyle}
            isPlaying={isPlaying}
            quality={quality}
            lang={lang}
            allowPerfMonitor={true}
            maxWidthClass="max-w-[320px]"
          />

          <div className="mx-auto flex max-w-[320px] items-center justify-between gap-2 rounded-xl border border-[#222536] bg-[#11131b] px-3 py-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="flex items-center gap-1.5 rounded-lg bg-[#4f46e5] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#4338ca] whitespace-nowrap shrink-0"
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
                onClick={() => setLocalTime(0)}
                className="rounded-lg border border-[#2b2f44] p-1.5 text-[#cbd5e1] hover:bg-[#1b1e2e]"
                aria-label={lang === 'uz' ? 'Sahnani boshidan koʻrish' : 'Restart scene preview'}
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
            <span className="font-mono-nums text-xs text-[#94a3b8]">
              {localTime.toFixed(1)} / {scene.duration.toFixed(1)}{' '}
              {lang === 'uz' ? 'soniya' : 's'}
            </span>
          </div>

          <p className="text-center text-[11px] text-[#7c849d]">
            {lang === 'uz'
              ? 'Kamerani aylantirish uchun ekranni barmoq yoki sichqoncha bilan suring.'
              : 'Drag directly on the 3D canvas to orbit freely.'}
          </p>
        </div>

        {/* Right: Scene Selector & Direction Controls */}
        <div className="space-y-6">
          {/* Scene tabs strip */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h1 className="font-display text-xl font-bold text-white">
                {lang === 'uz' ? 'Sahna studiyasi' : '3D Scene Studio'}
              </h1>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onAddScene}
                  className="flex items-center gap-1 rounded-lg bg-[#4f46e5] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#4338ca] whitespace-nowrap shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {lang === 'uz' ? 'Sahna qoʻshish' : 'Add Scene'}
                </button>
                {project.scenes.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onDeleteScene(safeIdx)}
                    className="rounded-lg border border-[#2b2f44] p-1.5 text-[#94a3b8] hover:border-red-500/40 hover:text-red-300"
                    aria-label={lang === 'uz' ? 'Sahnani oʻchirish' : 'Delete scene'}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex gap-2 overflow-x-auto pb-1">
              {project.scenes.map((sc, idx) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => onSelectSceneIndex(idx)}
                  className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors whitespace-nowrap shrink-0 ${
                    idx === safeIdx
                      ? 'border-[#6366f1] bg-[#1b1f38] text-white'
                      : 'border-[#222536] bg-[#11131b] text-[#94a3b8] hover:text-white'
                  }`}
                >
                  {sc.title} · {sc.duration} {lang === 'uz' ? 'soniya' : 's'}
                </button>
              ))}
            </div>
          </div>

          {/* Control Panels */}
          <div className="grid gap-5 sm:grid-cols-2">
            {/* Title & Duration */}
            <label className="space-y-1.5">
              <span className="text-xs font-medium text-[#cbd5e1]">
                {lang === 'uz' ? 'Sahna nomi' : 'Scene Title'}
              </span>
              <input
                type="text"
                value={scene.title}
                onChange={(e) => onUpdateScene(safeIdx, { title: e.target.value })}
                className="w-full rounded-lg border border-[#2a2e42] bg-[#11131b] px-3 py-2 text-sm text-white focus:border-[#6366f1] focus:outline-none"
              />
            </label>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="font-medium text-[#cbd5e1]">
                  {lang === 'uz' ? 'Davomiyligi' : 'Duration'}
                </span>
                <span className="font-mono-nums text-[#818cf8]">
                  {scene.duration} {lang === 'uz' ? 'soniya' : 's'}
                </span>
              </div>
              <input
                type="range"
                min={2}
                max={20}
                step={0.5}
                value={scene.duration}
                onChange={(e) => onUpdateScene(safeIdx, { duration: Number(e.target.value) })}
                className="studio-slider mt-2.5 w-full"
              />
            </div>

            {/* Distinct 3D City */}
            <div className="space-y-2 sm:col-span-2">
              <span className="text-xs font-medium text-[#cbd5e1]">
                {lang === 'uz' ? 'Shahar muhiti' : '3D City Environment'}
              </span>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                {CITIES.map((city) => (
                  <button
                    key={city.id}
                    type="button"
                    onClick={() => onUpdateScene(safeIdx, { cityId: city.id })}
                    className={`rounded-lg border p-2.5 text-left transition-colors ${
                      scene.cityId === city.id
                        ? 'border-[#6366f1] bg-[#1b1f38] text-white'
                        : 'border-[#222536] bg-[#11131b] text-[#94a3b8] hover:text-white'
                    }`}
                  >
                    <div
                      className="mb-1.5 h-2 w-full rounded"
                      style={{ background: `linear-gradient(90deg, ${city.skyTop}, ${city.skyHorizon})` }}
                    />
                    <span className="block truncate text-xs font-medium">{city.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Camera Preset */}
            <div className="space-y-2 sm:col-span-2">
              <span className="text-xs font-medium text-[#cbd5e1]">
                {lang === 'uz' ? 'Kamera rakursi' : 'Cinematic Camera Shot'}
              </span>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {CAMERA_PRESETS.map((cam) => (
                  <button
                    key={cam.id}
                    type="button"
                    onClick={() => onUpdateScene(safeIdx, { cameraPreset: cam.id })}
                    className={`rounded-lg border px-3 py-2 text-left transition-colors ${
                      scene.cameraPreset === cam.id
                        ? 'border-[#6366f1] bg-[#1b1f38] text-white'
                        : 'border-[#222536] bg-[#11131b] text-[#94a3b8] hover:text-white'
                    }`}
                  >
                    <span className="block text-xs font-medium">{optLabel(cam, lang)}</span>
                    <span className="block text-[11px] text-[#7c849d]">{optHint(cam, lang)}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Character Animation */}
            <label className="space-y-1.5">
              <span className="text-xs font-medium text-[#cbd5e1]">
                {lang === 'uz' ? 'Qahramon harakati' : 'Protagonist Animation'}
              </span>
              <select
                value={scene.animation}
                onChange={(e) => onUpdateScene(safeIdx, { animation: e.target.value as SceneItem['animation'] })}
                className="w-full rounded-lg border border-[#2a2e42] bg-[#11131b] px-3 py-2 text-sm text-white focus:border-[#6366f1] focus:outline-none"
              >
                {ANIMATION_OPTIONS.map((a) => (
                  <option key={a.id} value={a.id}>
                    {optLabel(a, lang)}
                  </option>
                ))}
              </select>
            </label>

            {/* Facial Expression */}
            <label className="space-y-1.5">
              <span className="text-xs font-medium text-[#cbd5e1]">
                {lang === 'uz' ? 'Yuz ifodasi' : 'Facial Expression'}
              </span>
              <select
                value={scene.expression}
                onChange={(e) => onUpdateScene(safeIdx, { expression: e.target.value as SceneItem['expression'] })}
                className="w-full rounded-lg border border-[#2a2e42] bg-[#11131b] px-3 py-2 text-sm text-white focus:border-[#6366f1] focus:outline-none"
              >
                {EXPRESSION_OPTIONS.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {optLabel(ex, lang)}
                  </option>
                ))}
              </select>
            </label>

            {/* Time of Day */}
            <label className="space-y-1.5">
              <span className="text-xs font-medium text-[#cbd5e1]">
                {lang === 'uz' ? 'Kun vaqti va yoritish' : 'Lighting / Time of Day'}
              </span>
              <select
                value={scene.timeOfDay}
                onChange={(e) => onUpdateScene(safeIdx, { timeOfDay: e.target.value as SceneItem['timeOfDay'] })}
                className="w-full rounded-lg border border-[#2a2e42] bg-[#11131b] px-3 py-2 text-sm text-white focus:border-[#6366f1] focus:outline-none"
              >
                {TIME_OF_DAY_OPTIONS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {optLabel(t, lang)}
                  </option>
                ))}
              </select>
            </label>

            {/* Weather Particles */}
            <label className="space-y-1.5">
              <span className="text-xs font-medium text-[#cbd5e1]">
                {lang === 'uz' ? 'Ob-havo' : 'Weather & Particles'}
              </span>
              <select
                value={scene.weather}
                onChange={(e) => onUpdateScene(safeIdx, { weather: e.target.value as SceneItem['weather'] })}
                className="w-full rounded-lg border border-[#2a2e42] bg-[#11131b] px-3 py-2 text-sm text-white focus:border-[#6366f1] focus:outline-none"
              >
                {WEATHER_OPTIONS.map((w) => (
                  <option key={w.id} value={w.id}>
                    {optLabel(w, lang)}
                  </option>
                ))}
              </select>
            </label>

            {/* Enemy / Monster */}
            <label className="space-y-1.5">
              <span className="text-xs font-medium text-[#cbd5e1]">
                {lang === 'uz' ? 'Raqib yoki maxluq' : 'Enemy / Monster'}
              </span>
              <select
                value={scene.enemyType}
                onChange={(e) => onUpdateScene(safeIdx, { enemyType: e.target.value as SceneItem['enemyType'] })}
                className="w-full rounded-lg border border-[#2a2e42] bg-[#11131b] px-3 py-2 text-sm text-white focus:border-[#6366f1] focus:outline-none"
              >
                {ENEMY_OPTIONS.map((en) => (
                  <option key={en.id} value={en.id}>
                    {optLabel(en, lang)}
                  </option>
                ))}
              </select>
            </label>

            {/* Transition */}
            <label className="space-y-1.5">
              <span className="text-xs font-medium text-[#cbd5e1]">
                {lang === 'uz' ? 'Sahnalar orasidagi oʻtish' : 'Scene Transition'}
              </span>
              <select
                value={scene.transition}
                onChange={(e) => onUpdateScene(safeIdx, { transition: e.target.value as SceneTransition })}
                className="w-full rounded-lg border border-[#2a2e42] bg-[#11131b] px-3 py-2 text-sm text-white focus:border-[#6366f1] focus:outline-none"
              >
                <option value="fade_black">
                  {lang === 'uz' ? 'Qora fonga ohista oʻtish' : 'Fade to Black'}
                </option>
                <option value="flash_blue">
                  {lang === 'uz' ? 'Koʻk nur chaqnashi' : 'Energy Blue Flash'}
                </option>
                <option value="zoom_fade">
                  {lang === 'uz' ? 'Yaqinlashib almashish' : 'Dramatic Zoom Fade'}
                </option>
                <option value="cut">
                  {lang === 'uz' ? 'Tezkor kesish' : 'Hard Cut'}
                </option>
              </select>
            </label>

            {/* Supernatural Ability Effect */}
            <label className="space-y-1.5">
              <span className="text-xs font-medium text-[#cbd5e1]">
                {lang === 'uz' ? 'Qahramon kuchi koʻrinishi' : 'Hero Ability Aura'}
              </span>
              <select
                value={scene.abilityEffect || ''}
                onChange={(e) =>
                  onUpdateScene(safeIdx, {
                    abilityEffect: (e.target.value || null) as AbilityId | null,
                  })
                }
                className="w-full rounded-lg border border-[#2a2e42] bg-[#11131b] px-3 py-2 text-sm text-white focus:border-[#6366f1] focus:outline-none"
              >
                <option value="">
                  {lang === 'uz' ? 'Qahramonning asosiy kuchi' : 'Use Character Default'}
                </option>
                {ABILITIES.map((ab) => (
                  <option key={ab.id} value={ab.id}>
                    {lang === 'uz' ? ab.uzName : `${ab.uzName} (${ab.name})`}
                  </option>
                ))}
              </select>
            </label>

            {/* Cinematic VFX Effect */}
            <label className="space-y-1.5">
              <span className="text-xs font-medium text-[#cbd5e1]">
                {lang === 'uz' ? 'Kino maxsus effekti' : 'Cinematic VFX Effect'}
              </span>
              <select
                value={scene.vfxEffect || 'none'}
                onChange={(e) => onUpdateScene(safeIdx, { vfxEffect: e.target.value as VfxType })}
                className="w-full rounded-lg border border-[#2a2e42] bg-[#11131b] px-3 py-2 text-sm text-white focus:border-[#6366f1] focus:outline-none"
              >
                {VFX_OPTIONS.map((v) => (
                  <option key={v.id} value={v.id}>
                    {optLabel(v, lang)}
                  </option>
                ))}
              </select>
            </label>

            {/* Location Exterior / Interior / Rooftop */}
            <label className="space-y-1.5">
              <span className="text-xs font-medium text-[#cbd5e1]">
                {lang === 'uz' ? 'Sahna joyi' : 'Location Mode'}
              </span>
              <select
                value={scene.locationMode || 'exterior'}
                onChange={(e) => onUpdateScene(safeIdx, { locationMode: e.target.value as LocationMode })}
                className="w-full rounded-lg border border-[#2a2e42] bg-[#11131b] px-3 py-2 text-sm text-white focus:border-[#6366f1] focus:outline-none"
              >
                {LOCATION_MODE_OPTIONS.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {optLabel(loc, lang)}
                  </option>
                ))}
              </select>
            </label>

            {/* Supporting Co-Star Character */}
            <label className="space-y-1.5">
              <span className="text-xs font-medium text-[#cbd5e1]">
                {lang === 'uz' ? 'Hamroh yoki ikkinchi qahramon' : 'Co-Star / Family & NPC Cast'}
              </span>
              <select
                value={scene.secondaryCast || 'none'}
                onChange={(e) => onUpdateScene(safeIdx, { secondaryCast: e.target.value as SecondaryCastId })}
                className="w-full rounded-lg border border-[#2a2e42] bg-[#11131b] px-3 py-2 text-sm text-white focus:border-[#6366f1] focus:outline-none"
              >
                {SECONDARY_CAST_OPTIONS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {optLabel(c, lang)}
                  </option>
                ))}
              </select>
              <span className="block text-[11px] text-[#7c849d]">
                {lang === 'uz' ? activeSecondaryMeta?.roleNoteUz : activeSecondaryMeta?.roleNote}
              </span>
            </label>

            {(scene.secondaryCast || 'none') !== 'none' && (
              <label className="space-y-1.5">
                <span className="text-xs font-medium text-[#cbd5e1]">
                  {lang === 'uz' ? 'Hamroh harakati' : 'Co-Star Action'}
                </span>
                <select
                  value={scene.secondaryAnimation || 'talk'}
                  onChange={(e) =>
                    onUpdateScene(safeIdx, { secondaryAnimation: e.target.value as SecondaryAnimation })
                  }
                  className="w-full rounded-lg border border-[#2a2e42] bg-[#11131b] px-3 py-2 text-sm text-white focus:border-[#6366f1] focus:outline-none"
                >
                  {SECONDARY_ANIM_OPTIONS.map((sa) => (
                    <option key={sa.id} value={sa.id}>
                      {optLabel(sa, lang)}
                    </option>
                  ))}
                </select>
              </label>
            )}

            {/* Floating Price / Quest HUD Tag */}
            <label className="space-y-1.5">
              <span className="text-xs font-medium text-[#cbd5e1]">
                {lang === 'uz' ? 'Ekrandagi narx yoki yozuv belgisi' : 'Floating 3D HUD Tag / Price'}
              </span>
              <input
                type="text"
                value={scene.hudPriceOrTag || ''}
                onChange={(e) => onUpdateScene(safeIdx, { hudPriceOrTag: e.target.value })}
                placeholder={lang === 'uz' ? 'Masalan: $12,000 yoki 50K VIP' : 'e.g. $12,000 or 50K VIP'}
                className="w-full rounded-lg border border-[#2a2e42] bg-[#11131b] px-3 py-2 text-sm text-white focus:border-[#6366f1] focus:outline-none"
              />
            </label>

            {/* Graphics Quality */}
            <label className="space-y-1.5">
              <span className="text-xs font-medium text-[#cbd5e1]">
                {lang === 'uz' ? 'Tasvir sifati (telefon tezligi)' : 'Graphics Quality (Android)'}
              </span>
              <select
                value={quality}
                onChange={(e) => onChangeQuality(e.target.value as GraphicsQuality)}
                className="w-full rounded-lg border border-[#2a2e42] bg-[#11131b] px-3 py-2 text-sm text-white focus:border-[#6366f1] focus:outline-none"
              >
                {GRAPHICS_OPTIONS.map((g) => (
                  <option key={g.id} value={g.id}>
                    {optLabel(g, lang)} — {optHint(g, lang)}
                  </option>
                ))}
              </select>
            </label>

            {/* NPC Danger Panic + Level Up Banner */}
            <div className="space-y-2.5 sm:col-span-2">
              <div className="flex flex-wrap items-center gap-6">
                <label className="flex items-center gap-2 text-xs font-medium text-[#cbd5e1]">
                  <input
                    type="checkbox"
                    checked={Boolean(scene.npcPanic)}
                    onChange={(e) => onUpdateScene(safeIdx, { npcPanic: e.target.checked })}
                    className="rounded border-[#2a2e42] bg-[#11131b] accent-[#6366f1]"
                  />
                  {lang === 'uz'
                    ? 'Shahar aholisi vahimaga tushib yugursin'
                    : 'NPCs React & Run Away (Danger Mode)'}
                </label>

                <label className="flex items-center gap-2 text-xs font-medium text-[#cbd5e1]">
                  <input
                    type="checkbox"
                    checked={scene.showLevelBanner}
                    onChange={(e) => onUpdateScene(safeIdx, { showLevelBanner: e.target.checked })}
                    className="rounded border-[#2a2e42] bg-[#11131b] accent-[#6366f1]"
                  />
                  {lang === 'uz'
                    ? 'Daraja oshishi yozuvini koʻrsatish'
                    : 'Show RPG Level / Quest Banner'}
                </label>
              </div>

              {scene.showLevelBanner && (
                <input
                  type="text"
                  value={scene.levelBannerText}
                  onChange={(e) => onUpdateScene(safeIdx, { levelBannerText: e.target.value })}
                  placeholder="DARAJA OSHDI · 5-DARAJA"
                  className="w-full rounded-lg border border-[#2a2e42] bg-[#11131b] px-3 py-2 text-xs text-white focus:border-[#6366f1] focus:outline-none"
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface CharacterEditorViewProps {
  project: StudioProject;
  quality: GraphicsQuality;
  lang?: StudioLanguage;
  onUpdateCharacter: (patch: Partial<CharacterConfig>) => void;
  onUpdateCastMember?: (idx: number, patch: Partial<CharacterConfig>) => void;
}

export const CharacterEditorView: React.FC<CharacterEditorViewProps> = ({
  project,
  quality,
  lang = 'uz',
  onUpdateCharacter,
  onUpdateCastMember,
}) => {
  const roster = project.castRoster && project.castRoster.length > 0 ? project.castRoster : [project.character];
  const [selectedMemberIdx, setSelectedMemberIdx] = useState(0);
  const safeMemberIdx = Math.min(selectedMemberIdx, Math.max(0, roster.length - 1));
  const char = safeMemberIdx === 0 ? project.character : roster[safeMemberIdx] || project.character;

  const updateActiveChar = (patch: Partial<CharacterConfig>) => {
    if (safeMemberIdx === 0 || !onUpdateCastMember) {
      onUpdateCharacter(patch);
    } else {
      onUpdateCastMember(safeMemberIdx, patch);
    }
  };

  const [previewAnim, setPreviewAnim] = useState<SceneItem['animation']>('idle');
  const [isPlaying, setIsPlaying] = useState(true);
  const [globalTime, setGlobalTime] = useState(0);

  useEffect(() => {
    if (!isPlaying) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      setGlobalTime((t) => t + dt);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying]);

  const previewScene: SceneItem = {
    id: 'char-preview',
    title: lang === 'uz' ? 'Qahramon koʻrinishi' : 'Character Preview',
    narrationText: '',
    whyHappens: '',
    heroReaction: '',
    duration: 10,
    cityId: project.cityTheme,
    locationMode: 'exterior',
    timeOfDay: 'day',
    weather: 'none',
    cameraPreset: 'closeup_hero',
    animation: previewAnim,
    expression: char.expression,
    secondaryCast: 'none',
    enemyType: 'none',
    heroLevelOverride: char.level,
    abilityEffect: char.activeAbility,
    transition: 'cut',
    showLevelBanner: false,
    levelBannerText: '',
  };

  const grantXp = (amount: number) => {
    let nextXp = char.xp + amount;
    let nextLevel = char.level;
    let nextMax = char.maxXp;
    const unlocked = new Set<AbilityId>(char.unlockedAbilities);

    while (nextXp >= nextMax) {
      nextXp -= nextMax;
      nextLevel += 1;
      nextMax = Math.round(nextMax * 1.25);
    }

    ABILITIES.forEach((ab) => {
      if (nextLevel >= ab.unlockLevel) unlocked.add(ab.id);
    });

    updateActiveChar({
      xp: nextXp,
      level: nextLevel,
      maxXp: nextMax,
      unlockedAbilities: Array.from(unlocked),
    });
  };

  return (
    <div className="mx-auto max-w-7xl p-4 sm:p-6">
      {roster.length > 1 && (
        <div className="mb-5 flex flex-wrap items-center gap-2 border-b border-[#1e2230] pb-4">
          <span className="text-xs font-medium text-[#94a3b8]">
            {lang === 'uz' ? 'Qahramonlar tarkibi:' : 'Cast Roster:'}
          </span>
          {roster.map((member, idx) => (
            <button
              key={member.id || `${member.name}-${idx}`}
              type="button"
              onClick={() => setSelectedMemberIdx(idx)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                safeMemberIdx === idx
                  ? 'border-[#6366f1] bg-[#1b1f38] text-white'
                  : 'border-[#222536] bg-[#11131b] text-[#94a3b8] hover:text-white'
              }`}
            >
              {idx === 0
                ? `${lang === 'uz' ? 'Bosh qahramon' : 'Hero'} · ${project.character.name}`
                : member.name}
            </button>
          ))}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        {/* Left: Live Character 3D Turntable */}
        <div className="space-y-4">
          <StudioViewport
            scene={previewScene}
            localTime={globalTime}
            globalTime={globalTime}
            character={char}
            castRoster={project.castRoster}
            isPlaying={isPlaying}
            quality={quality}
            lang={lang}
            allowPerfMonitor={true}
            showSubtitles={false}
            showLevelBanners={false}
            maxWidthClass="max-w-[320px]"
          />

          <div className="mx-auto flex max-w-[320px] items-center justify-between gap-2 rounded-lg border border-[#222536] bg-[#11131b] px-3 py-1.5">
            <button
              type="button"
              onClick={() => setIsPlaying((v) => !v)}
              className="flex items-center gap-1.5 rounded bg-[#4f46e5] px-3 py-1 text-xs font-semibold text-white hover:bg-[#4338ca]"
            >
              {isPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              {isPlaying
                ? lang === 'uz'
                  ? 'Toʻxtatish'
                  : 'Pause'
                : lang === 'uz'
                ? 'Ijro etish'
                : 'Play'}
            </button>
            <span className="text-[11px] text-[#8b93ab]">
              {lang === 'uz' ? 'Har tomondan koʻrish uchun aylantiring' : 'Drag to inspect 360°'}
            </span>
          </div>

          <div className="mx-auto flex max-w-[320px] flex-wrap justify-center gap-1.5">
            {ANIMATION_OPTIONS.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => {
                  setPreviewAnim(a.id);
                  setIsPlaying(true);
                }}
                className={`rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  previewAnim === a.id
                    ? 'border-[#6366f1] bg-[#1b1f38] text-white'
                    : 'border-[#222536] bg-[#11131b] text-[#94a3b8] hover:text-white'
                }`}
              >
                {optLabel(a, lang)}
              </button>
            ))}
          </div>
        </div>

        {/* Right: Appearance + RPG Progression */}
        <div className="space-y-6">
          <div className="border-b border-[#1e2230] pb-4">
            <h1 className="font-display text-2xl font-bold text-white">
              {lang === 'uz' ? 'Qahramon muharriri' : 'Character Editor'}
            </h1>
            <p className="mt-1 text-sm text-[#94a3b8]">
              {lang === 'uz'
                ? 'Har bir qahramonning tashqi koʻrinishi, kiyimi va kuchini barcha sahnalar uchun moslang.'
                : 'Keep the protagonist visually consistent across every scene and episode.'}
            </p>
          </div>

          {/* Level & Progression */}
          <div className="rounded-xl border border-[#222536] bg-[#11131b] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-semibold text-white">
                  {char.name} · {lang === 'uz' ? `${char.level}-daraja` : `Level ${char.level}`}
                </h2>
                <p className="font-mono-nums text-xs text-[#8b93ab]">
                  {lang === 'uz'
                    ? `Tajriba ${char.xp} / ${char.maxXp} · Topshiriq: ${char.hiddenMissionTitle} (${char.hiddenMissionProgress}/${char.hiddenMissionTarget})`
                    : `XP ${char.xp} / ${char.maxXp} · Mission: ${char.hiddenMissionTitle} (${char.hiddenMissionProgress}/${char.hiddenMissionTarget})`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => grantXp(60)}
                className="flex items-center gap-1.5 rounded-lg bg-[#7c3aed] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#6d28d9] whitespace-nowrap shrink-0"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {lang === 'uz' ? '+60 tajriba qoʻshish' : 'Gain +60 XP'}
              </button>
            </div>

            <div className="h-2 w-full overflow-hidden rounded-full bg-[#1e2233]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#4f46e5] to-[#a855f7] transition-all"
                style={{ width: `${Math.min(100, (char.xp / char.maxXp) * 100)}%` }}
              />
            </div>

            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {ABILITIES.map((ab) => {
                const unlocked = char.level >= ab.unlockLevel || char.unlockedAbilities.includes(ab.id);
                const active = char.activeAbility === ab.id;
                return (
                  <button
                    key={ab.id}
                    type="button"
                    onClick={() => {
                      if (!unlocked) return;
                      updateActiveChar({ activeAbility: active ? null : ab.id });
                    }}
                    disabled={!unlocked}
                    className={`rounded-lg border p-3 text-left transition-colors ${
                      active
                        ? 'border-[#6366f1] bg-[#1c2038]'
                        : unlocked
                        ? 'border-[#262a3f] bg-[#141724] hover:border-[#3d4363]'
                        : 'border-[#1d2030] bg-[#0e1017] opacity-55 cursor-not-allowed'
                    }`}
                  >
                    <p className="text-xs font-semibold text-white">
                      {lang === 'uz' ? ab.uzName : ab.name}
                    </p>
                    <p className="text-[11px] text-[#8b93ab]">
                      {unlocked
                        ? active
                          ? lang === 'uz'
                            ? 'Qahramonda faol'
                            : 'Active on 3D hero'
                          : lang === 'uz'
                          ? 'Yoqish uchun bosing'
                          : 'Click to activate'
                        : lang === 'uz'
                        ? `${ab.unlockLevel}-darajada ochiladi`
                        : `Unlocks Lv ${ab.unlockLevel}`}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Identity, Proportions & Outfit Style */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="space-y-1.5">
              <span className="text-xs font-medium text-[#cbd5e1]">
                {lang === 'uz' ? 'Qahramon ismi' : 'Character Name'}
              </span>
              <input
                type="text"
                value={char.name}
                onChange={(e) => updateActiveChar({ name: e.target.value })}
                className="w-full rounded-lg border border-[#2a2e42] bg-[#11131b] px-3 py-2 text-sm text-white focus:border-[#6366f1] focus:outline-none"
              />
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-medium text-[#cbd5e1]">
                {lang === 'uz' ? 'Gavda tuzilishi' : 'Body Proportions'}
              </span>
              <select
                value={char.bodyType || DEFAULT_CHARACTER.bodyType}
                onChange={(e) => updateActiveChar({ bodyType: e.target.value as BodyType })}
                className="w-full rounded-lg border border-[#2a2e42] bg-[#11131b] px-3 py-2 text-sm text-white focus:border-[#6366f1] focus:outline-none"
              >
                {BODY_TYPE_OPTIONS.map((b) => (
                  <option key={b.id} value={b.id}>
                    {optLabel(b, lang)} — {optHint(b, lang)}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-medium text-[#cbd5e1]">
                {lang === 'uz' ? 'Kiyim uslubi' : 'Outfit Style'}
              </span>
              <select
                value={char.outfitStyle || DEFAULT_CHARACTER.outfitStyle}
                onChange={(e) => updateActiveChar({ outfitStyle: e.target.value as OutfitStyle })}
                className="w-full rounded-lg border border-[#2a2e42] bg-[#11131b] px-3 py-2 text-sm text-white focus:border-[#6366f1] focus:outline-none"
              >
                {OUTFIT_STYLE_OPTIONS.map((o) => (
                  <option key={o.id} value={o.id}>
                    {optLabel(o, lang)}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-medium text-[#cbd5e1]">
                {lang === 'uz' ? 'Kiyim naqshi' : 'Outfit Pattern'}
              </span>
              <select
                value={char.outfitPattern || 'solid'}
                onChange={(e) => updateActiveChar({ outfitPattern: e.target.value as OutfitPattern })}
                className="w-full rounded-lg border border-[#2a2e42] bg-[#11131b] px-3 py-2 text-sm text-white focus:border-[#6366f1] focus:outline-none"
              >
                {OUTFIT_PATTERN_OPTIONS.map((op) => (
                  <option key={op.id} value={op.id}>
                    {optLabel(op, lang)}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-medium text-[#cbd5e1]">
                {lang === 'uz' ? 'Bosh kiyim (Doʻppi / Kepka / Qalpoq)' : 'Headgear (Doppi / Cap / Chef)'}
              </span>
              <select
                value={char.headgear || 'none'}
                onChange={(e) => updateActiveChar({ headgear: e.target.value as HeadgearType })}
                className="w-full rounded-lg border border-[#2a2e42] bg-[#11131b] px-3 py-2 text-sm text-white focus:border-[#6366f1] focus:outline-none"
              >
                {HEADGEAR_OPTIONS.map((hg) => (
                  <option key={hg.id} value={hg.id}>
                    {optLabel(hg, lang)}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-medium text-[#cbd5e1]">
                {lang === 'uz' ? 'Koʻkrak belgisi / Soat' : 'Chest Badge / Timer'}
              </span>
              <select
                value={char.chestBadge || 'none'}
                onChange={(e) => updateActiveChar({ chestBadge: e.target.value as ChestBadgeType })}
                className="w-full rounded-lg border border-[#2a2e42] bg-[#11131b] px-3 py-2 text-sm text-white focus:border-[#6366f1] focus:outline-none"
              >
                {CHEST_BADGE_OPTIONS.map((cb) => (
                  <option key={cb.id} value={cb.id}>
                    {optLabel(cb, lang)}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-medium text-[#cbd5e1]">
                {lang === 'uz' ? 'Soch turmagi' : 'Hair Style'}
              </span>
              <select
                value={char.hairStyle}
                onChange={(e) => updateActiveChar({ hairStyle: e.target.value as HairStyle })}
                className="w-full rounded-lg border border-[#2a2e42] bg-[#11131b] px-3 py-2 text-sm text-white focus:border-[#6366f1] focus:outline-none"
              >
                {HAIR_STYLE_OPTIONS.map((h) => (
                  <option key={h.id} value={h.id}>
                    {optLabel(h, lang)}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-medium text-[#cbd5e1]">
                {lang === 'uz' ? 'Yuz tuzilishi' : 'Face Structure & Features'}
              </span>
              <select
                value={char.facePreset || DEFAULT_CHARACTER.facePreset}
                onChange={(e) => updateActiveChar({ facePreset: e.target.value as FacePreset })}
                className="w-full rounded-lg border border-[#2a2e42] bg-[#11131b] px-3 py-2 text-sm text-white focus:border-[#6366f1] focus:outline-none"
              >
                {FACE_PRESET_OPTIONS.map((fp) => (
                  <option key={fp.id} value={fp.id}>
                    {optLabel(fp, lang)}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-medium text-[#cbd5e1]">
                {lang === 'uz' ? 'Asosiy yuz ifodasi' : 'Default Expression'}
              </span>
              <select
                value={char.expression}
                onChange={(e) => updateActiveChar({ expression: e.target.value as CharacterConfig['expression'] })}
                className="w-full rounded-lg border border-[#2a2e42] bg-[#11131b] px-3 py-2 text-sm text-white focus:border-[#6366f1] focus:outline-none"
              >
                {EXPRESSION_OPTIONS.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {optLabel(ex, lang)}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-medium text-[#cbd5e1]">
                {lang === 'uz' ? 'Qoʻshimcha buyum' : '3D Accessory / Prop'}
              </span>
              <select
                value={char.accessory || DEFAULT_CHARACTER.accessory}
                onChange={(e) => updateActiveChar({ accessory: e.target.value as AccessoryType })}
                className="w-full rounded-lg border border-[#2a2e42] bg-[#11131b] px-3 py-2 text-sm text-white focus:border-[#6366f1] focus:outline-none"
              >
                {ACCESSORY_OPTIONS.map((ac) => (
                  <option key={ac.id} value={ac.id}>
                    {optLabel(ac, lang)}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-medium text-[#cbd5e1]">
                {lang === 'uz' ? 'Yurish uslubi' : 'Walk & Movement Style'}
              </span>
              <select
                value={char.walkStyle || DEFAULT_CHARACTER.walkStyle}
                onChange={(e) => updateActiveChar({ walkStyle: e.target.value as WalkStyle })}
                className="w-full rounded-lg border border-[#2a2e42] bg-[#11131b] px-3 py-2 text-sm text-white focus:border-[#6366f1] focus:outline-none"
              >
                {WALK_STYLE_OPTIONS.map((w) => (
                  <option key={w.id} value={w.id}>
                    {optLabel(w, lang)}
                  </option>
                ))}
              </select>
            </label>

            <div className="flex items-end gap-4 pb-1">
              <label className="flex items-center gap-2 text-xs text-[#cbd5e1]">
                <input
                  type="checkbox"
                  checked={char.hasCape}
                  onChange={(e) => updateActiveChar({ hasCape: e.target.checked })}
                  className="accent-[#6366f1]"
                />
                {lang === 'uz' ? 'Yopinchiq (Plash)' : 'Cape'}
              </label>
              <label className="flex items-center gap-2 text-xs text-[#cbd5e1]">
                <input
                  type="checkbox"
                  checked={char.hasWeapon}
                  onChange={(e) => updateActiveChar({ hasWeapon: e.target.checked })}
                  className="accent-[#6366f1]"
                />
                {lang === 'uz' ? 'Nurli qilich' : 'Energy Blade'}
              </label>
            </div>
          </div>

          {/* Color Pickers */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {[
              { labelUz: 'Teri rangi', labelEn: 'Skin', key: 'skinColor' as const },
              { labelUz: 'Kurtka', labelEn: 'Jacket', key: 'jacketColor' as const },
              { labelUz: 'Koʻylak', labelEn: 'Shirt', key: 'shirtColor' as const },
              { labelUz: 'Shim', labelEn: 'Pants', key: 'pantsColor' as const },
              { labelUz: 'Oyoq kiyim', labelEn: 'Shoes', key: 'shoeColor' as const },
              { labelUz: 'Soch rangi', labelEn: 'Hair', key: 'hairColor' as const },
              { labelUz: 'Nur rangi', labelEn: 'Energy', key: 'accentColor' as const },
            ].map((item) => (
              <label
                key={item.key}
                className="flex flex-col gap-1.5 rounded-lg border border-[#222536] bg-[#11131b] p-3"
              >
                <span className="text-[11px] text-[#94a3b8]">
                  {lang === 'uz' ? item.labelUz : item.labelEn}
                </span>
                <input
                  type="color"
                  value={char[item.key]}
                  onChange={(e) => updateActiveChar({ [item.key]: e.target.value })}
                  className="h-8 w-full cursor-pointer rounded border-0 bg-transparent"
                />
              </label>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

