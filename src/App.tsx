/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  Clapperboard,
  Download,
  FolderOpen,
  Globe,
  Menu,
  SlidersHorizontal,
  Sparkles,
  User,
  Wand2,
  X,
} from 'lucide-react';
import { AiDirectorDrawer } from './components/AiDirectorDrawer';
import { CreateFilmWizard } from './components/views/CreateFilmWizard';
import { SavedProjectsView } from './components/views/DashboardView';
import {
  CharacterEditorView,
  SceneStudioView,
} from './components/views/SceneAndCharacterViews';
import {
  AudioStudioView,
  StoryCreatorView,
  SubtitleEditorView,
} from './components/views/StoryAudioSubViews';
import {
  ExportCenterView,
  TimelineView,
} from './components/views/TimelineAndExportViews';
import { UI_COPY } from './data/i18n';
import {
  CITIES,
  createProjectFromTemplate,
  createSubtitleLinesFromScenes,
  formatTimecode,
  getTotalDuration,
  normalizeProject,
  PRIMARY_CITIES,
  STORY_TEMPLATES,
} from './data/presets';
import { AssistantResponse } from './services/aiService';
import { detectExportCapabilities } from './services/exportEngine';
import {
  loadActiveProjectId,
  loadProjects,
  saveActiveProjectId,
  saveProjects,
} from './services/storage';
import {
  AppStudioView,
  AudioConfig,
  BeginnerStep,
  CharacterConfig,
  CityId,
  ExportCapabilities,
  GraphicsQuality,
  SceneItem,
  StoryMeta,
  StudioLanguage,
  StudioProject,
  StudioSection,
  SubtitleItem,
  SubtitleStyle,
} from './types/studio';

function getInitialProjects(): { projects: StudioProject[]; activeId: string } {
  const existing = loadProjects().map(normalizeProject);
  if (existing.length > 0) {
    const savedActive = loadActiveProjectId();
    const match = existing.find((p) => p.id === savedActive);
    return { projects: existing, activeId: match ? match.id : existing[0].id };
  }
  const starter = createProjectFromTemplate(STORY_TEMPLATES[0]);
  saveProjects([starter]);
  saveActiveProjectId(starter.id);
  return { projects: [starter], activeId: starter.id };
}

type CastWorldsTab = 'cast' | 'worlds';
type TimelineSubTab = 'timeline' | 'script' | 'audio' | 'subtitles';

export default function App() {
  const [initial] = useState(getInitialProjects);
  const [projects, setProjects] = useState<StudioProject[]>(initial.projects);
  const [activeId, setActiveId] = useState<string>(initial.activeId);
  const [view, setView] = useState<AppStudioView>('create-film');
  const [wizardStep, setWizardStep] = useState<BeginnerStep>(1);
  const [castWorldsTab, setCastWorldsTab] = useState<CastWorldsTab>('cast');
  const [timelineTab, setTimelineTab] = useState<TimelineSubTab>('timeline');
  const [selectedSceneIndex, setSelectedSceneIndex] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [aiDrawerOpen, setAiDrawerOpen] = useState(false);
  const [capabilities, setCapabilities] = useState<ExportCapabilities | null>(null);

  const [lang, setLang] = useState<StudioLanguage>(() => {
    try {
      const saved = localStorage.getItem('nova_studio_lang_v1');
      if (saved === 'en' || saved === 'uz') return saved;
    } catch {
      // ignore
    }
    return 'uz';
  });

  const [graphicsQuality, setGraphicsQuality] = useState<GraphicsQuality>(() => {
    try {
      const saved = localStorage.getItem('nova_graphics_quality_v1');
      if (saved === 'low' || saved === 'medium' || saved === 'high') return saved;
    } catch {
      // ignore
    }
    return 'medium';
  });

  useEffect(() => {
    try {
      localStorage.setItem('nova_studio_lang_v1', lang);
    } catch {
      // ignore
    }
  }, [lang]);

  useEffect(() => {
    try {
      localStorage.setItem('nova_graphics_quality_v1', graphicsQuality);
    } catch {
      // ignore
    }
  }, [graphicsQuality]);

  const activeProject = projects.find((p) => p.id === activeId) || projects[0];
  const t = UI_COPY[lang];
  const totalDur = getTotalDuration(activeProject.scenes);

  useEffect(() => {
    detectExportCapabilities(lang).then(setCapabilities).catch(() => {});
  }, [lang]);

  useEffect(() => {
    saveProjects(projects);
  }, [projects]);

  useEffect(() => {
    saveActiveProjectId(activeId);
  }, [activeId]);

  const mutateActive = useCallback(
    (updater: (p: StudioProject) => StudioProject) => {
      setProjects((prev) =>
        prev.map((p) =>
          p.id === activeProject.id
            ? { ...updater(p), updatedAt: new Date().toISOString() }
            : p
        )
      );
    },
    [activeProject.id]
  );

  const handleUpdateProjectMeta = (patch: Partial<StudioProject>) => {
    mutateActive((p) => ({ ...p, ...patch }));
  };

  const handleReplaceProject = (nextProj: StudioProject) => {
    const normalized = normalizeProject(nextProj);
    setProjects((prev) => [normalized, ...prev.filter((p) => p.id !== normalized.id)]);
    setActiveId(normalized.id);
    setSelectedSceneIndex(0);
  };

  const handleUpdateScene = (idx: number, patch: Partial<SceneItem>) => {
    mutateActive((p) => ({
      ...p,
      scenes: p.scenes.map((sc, i) => (i === idx ? { ...sc, ...patch } : sc)),
    }));
  };

  const handleAddScene = () => {
    mutateActive((p) => {
      const last = p.scenes[p.scenes.length - 1];
      const nextCityId = last?.cityId || p.cityTheme;
      const nextScene: SceneItem = {
        id: `scene-${Date.now()}`,
        title: `${p.scenes.length + 1}. Yangi sahna`,
        narrationText: 'Bu sahnada kutilmagan voqea sodir boʻladi.',
        whyHappens: 'Shahar qonunlari yana ishga tushdi.',
        heroReaction: 'Qahramon oldinga qarab diqqat bilan kuzatadi.',
        duration: 4.5,
        cityId: nextCityId,
        locationMode: 'exterior',
        timeOfDay: nextCityId === 'blogger' || nextCityId === 'vaqt' || nextCityId === 'sohil' || nextCityId === 'qum' ? 'day' : 'sunset',
        weather: 'none',
        cameraPreset: 'medium_shot',
        animation: 'walk',
        expression: 'determined',
        secondaryCast: 'none',
        secondaryAnimation: 'talk',
        enemyType: 'none',
        heroLevelOverride: null,
        abilityEffect: null,
        transition: 'fade_black',
        showLevelBanner: false,
        levelBannerText: '',
      };
      return { ...p, scenes: [...p.scenes, nextScene] };
    });
    setSelectedSceneIndex(activeProject.scenes.length);
  };

  const handleDeleteScene = (idx: number) => {
    if (activeProject.scenes.length <= 1) return;
    mutateActive((p) => ({
      ...p,
      scenes: p.scenes.filter((_, i) => i !== idx),
    }));
    setSelectedSceneIndex((prev) => Math.max(0, Math.min(prev, activeProject.scenes.length - 2)));
  };

  const handleMoveScene = (from: number, to: number) => {
    mutateActive((p) => {
      const arr = [...p.scenes];
      if (to < 0 || to >= arr.length) return p;
      const [moved] = arr.splice(from, 1);
      arr.splice(to, 0, moved);
      return { ...p, scenes: arr };
    });
  };

  const handleUpdateCharacter = (patch: Partial<CharacterConfig>) => {
    mutateActive((p) => {
      const nextHero = { ...p.character, ...patch };
      const roster = p.castRoster && p.castRoster.length > 0 ? [...p.castRoster] : [nextHero];
      roster[0] = { ...roster[0], ...patch };
      return {
        ...p,
        character: nextHero,
        castRoster: roster,
      };
    });
  };

  const handleUpdateCastMember = (idx: number, patch: Partial<CharacterConfig>) => {
    mutateActive((p) => {
      const roster = p.castRoster && p.castRoster.length > 0 ? [...p.castRoster] : [{ ...p.character }];
      if (idx === 0) {
        const nextHero = { ...p.character, ...patch };
        roster[0] = { ...roster[0], ...patch };
        return { ...p, character: nextHero, castRoster: roster };
      }
      if (!roster[idx]) return p;
      roster[idx] = { ...roster[idx], ...patch };
      return { ...p, castRoster: roster };
    });
  };

  const handleUpdateStory = (patch: Partial<StoryMeta>) => {
    mutateActive((p) => ({
      ...p,
      story: { ...p.story, ...patch },
    }));
  };

  const handleUpdateAudio = (patch: Partial<AudioConfig>) => {
    mutateActive((p) => ({
      ...p,
      audio: { ...p.audio, ...patch },
    }));
  };

  const handleUpdateSubtitles = (subs: SubtitleItem[]) => {
    mutateActive((p) => ({ ...p, subtitles: subs }));
  };

  const handleUpdateSubtitleStyle = (patch: Partial<SubtitleStyle>) => {
    mutateActive((p) => ({
      ...p,
      subtitleStyle: { ...p.subtitleStyle, ...patch },
    }));
  };

  const handleSyncSubtitlesFromScript = () => {
    mutateActive((p) => ({
      ...p,
      subtitles: createSubtitleLinesFromScenes(p.scenes),
    }));
    setView('timeline');
    setTimelineTab('subtitles');
  };

  const handleSyncSubtitlesInPlace = () => {
    mutateActive((p) => ({
      ...p,
      subtitles: createSubtitleLinesFromScenes(p.scenes),
    }));
  };

  const handleCreateProject = (newProj: StudioProject) => {
    const normalized = normalizeProject(newProj);
    setProjects((prev) => [normalized, ...prev]);
    setActiveId(normalized.id);
    setSelectedSceneIndex(0);
    setView('scene-studio');
  };

  const handleDuplicateNextEpisode = (src: StudioProject) => {
    const nextEpNum = src.story.episodeNumber + 1;
    const copy: StudioProject = normalizeProject({
      ...src,
      id: `proj-${Date.now()}`,
      title: `${src.title.replace(/\s*Ep\s*\d+$/i, '')} Ep ${nextEpNum}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      story: { ...src.story, episodeNumber: nextEpNum },
      character: { ...src.character },
      scenes: src.scenes.map((s, idx) => ({ ...s, id: `scene-${Date.now()}-${idx}` })),
      subtitles: src.subtitles.map((sub, idx) => ({ ...sub, id: `sub-${Date.now()}-${idx}` })),
      audio: { ...src.audio, narrationFileId: null, narrationFileName: null, narrationDuration: 0 },
    });
    setProjects((prev) => [copy, ...prev]);
    setActiveId(copy.id);
    setSelectedSceneIndex(0);
    setView('cast-worlds');
    setCastWorldsTab('worlds');
  };

  const handleDeleteProject = (id: string) => {
    if (projects.length <= 1) return;
    const remaining = projects.filter((p) => p.id !== id);
    setProjects(remaining);
    if (activeId === id) {
      setActiveId(remaining[0].id);
      setSelectedSceneIndex(0);
    }
  };

  const handleSwitchWorldTheme = (cityId: CityId) => {
    mutateActive((p) => ({
      ...p,
      cityTheme: cityId,
      scenes: p.scenes.map((s) => ({ ...s, cityId })),
    }));
  };

  const handleApplyAssistantPatch = (patch: AssistantResponse) => {
    mutateActive((p) => {
      const nextScenes = p.scenes.map((sc, idx) => {
        const upd = patch.sceneUpdates?.find((u) => u.sceneIndex === idx);
        if (!upd) return sc;
        return {
          ...sc,
          ...(upd.title ? { title: upd.title } : {}),
          ...(upd.narrationText ? { narrationText: upd.narrationText } : {}),
          ...(typeof upd.duration === 'number' ? { duration: Math.max(2.5, Math.min(25, upd.duration)) } : {}),
          ...(upd.cameraPreset ? { cameraPreset: upd.cameraPreset } : {}),
          ...(upd.animation ? { animation: upd.animation } : {}),
          ...(upd.expression ? { expression: upd.expression } : {}),
          ...(upd.locationMode ? { locationMode: upd.locationMode } : {}),
          ...(upd.timeOfDay ? { timeOfDay: upd.timeOfDay } : {}),
          ...(upd.weather ? { weather: upd.weather } : {}),
          ...(upd.vfxEffect ? { vfxEffect: upd.vfxEffect } : {}),
        };
      });

      return {
        ...p,
        title: patch.patchTitle || p.title,
        story: {
          ...p.story,
          cityLaw: patch.cityLaw || p.story.cityLaw,
          endingHook: patch.endingHook || p.story.endingHook,
        },
        scenes: nextScenes,
        subtitles: createSubtitleLinesFromScenes(nextScenes),
      };
    });
  };

  const navigate = (next: StudioSection) => {
    setMobileMenuOpen(false);
    if (next === 'create-film' || next === 'new-project' || next === 'dashboard') {
      setView('create-film');
      if (next === 'new-project') setWizardStep(1);
      return;
    }
    if (next === 'scene-studio') {
      setView('scene-studio');
      return;
    }
    if (next === 'cast-worlds' || next === 'character-editor') {
      setView('cast-worlds');
      setCastWorldsTab('cast');
      return;
    }
    if (next === 'story-creator') {
      setView('timeline');
      setTimelineTab('script');
      return;
    }
    if (next === 'audio-studio') {
      setView('timeline');
      setTimelineTab('audio');
      return;
    }
    if (next === 'subtitle-editor') {
      setView('timeline');
      setTimelineTab('subtitles');
      return;
    }
    if (next === 'timeline') {
      setView('timeline');
      setTimelineTab('timeline');
      return;
    }
    if (next === 'export-center') {
      setView('export-center');
      return;
    }
    if (next === 'saved-projects') {
      setView('saved-projects');
    }
  };

  const NAV_ITEMS: { id: AppStudioView; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'create-film', label: t.nav.createFilm, icon: Wand2 },
    { id: 'scene-studio', label: t.nav.sceneStudio, icon: Clapperboard },
    { id: 'cast-worlds', label: t.nav.castWorlds, icon: User },
    { id: 'timeline', label: t.nav.timeline, icon: SlidersHorizontal },
    { id: 'export-center', label: t.nav.exportCenter, icon: Download },
  ];

  const activeCityMeta = CITIES.find((c) => c.id === activeProject.cityTheme) || CITIES[0];

  return (
    <div className="flex min-h-screen flex-col bg-[#09090d] text-[#f1f3f9]">
      {/* Clean 3-Zone Top Header Bar */}
      <header className="sticky top-0 z-30 border-b border-[#1b1e2e] bg-[#0c0d14]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-6 px-4 sm:px-6">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => {
              setView('create-film');
              setWizardStep(1);
            }}
            className="font-display text-left text-base font-extrabold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            {t.brandTitle}
          </button>

          {/* Zone 2: Primary Single-Line Navigation (Desktop) */}
          <nav className="hidden lg:flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`flex items-center gap-2 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#1b1f38] text-white'
                      : 'text-[#94a3b8] hover:bg-[#141724] hover:text-white'
                  }`}
                >
                  <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#818cf8]' : 'text-[#64748b]'}`} />
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary CTA + Mobile Menu Trigger */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setView('create-film');
                setWizardStep(1);
              }}
              className="rounded-lg bg-[#4f46e5] px-3.5 py-2 text-xs font-bold tracking-wide text-white transition-colors hover:bg-[#4338ca] whitespace-nowrap shrink-0"
            >
              {t.ctaCreateFilm}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="rounded-lg border border-[#262a3d] bg-[#141724] p-2 text-[#e2e8f0] lg:hidden"
              aria-label={lang === 'uz' ? 'Navigatsiya menyusi' : 'Toggle studio navigation'}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Workspace Sub-Bar: Active Project Info, UZ/EN Language Switch, Saved Projects & AI Director */}
      <div className="border-b border-[#161926] bg-[#0a0b11]">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-white">
              {activeProject.title}
              <span className="ml-2 font-mono-nums font-normal text-[#8b93ab]">
                {activeCityMeta.name} · {activeProject.scenes.length} {t.common.scenes} · {formatTimecode(totalDur)}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setLang((prev) => (prev === 'uz' ? 'en' : 'uz'))}
              className="flex items-center gap-1.5 rounded-lg border border-[#262a3d] bg-[#121420] px-2.5 py-1.5 text-xs font-semibold text-[#cbd5e1] hover:text-white whitespace-nowrap shrink-0"
              aria-label={lang === 'uz' ? 'Tilni almashtirish' : 'Switch Language'}
            >
              <Globe className="h-3.5 w-3.5 text-[#818cf8]" />
              {lang.toUpperCase()}
            </button>

            <button
              type="button"
              onClick={() => navigate('saved-projects')}
              className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                view === 'saved-projects'
                  ? 'border-[#6366f1] bg-[#1b1f38] text-white'
                  : 'border-[#262a3d] bg-[#121420] text-[#cbd5e1] hover:text-white'
              }`}
            >
              <FolderOpen className="h-3.5 w-3.5" />
              {t.nav.savedProjects}
            </button>

            <button
              type="button"
              onClick={() => setAiDrawerOpen(true)}
              className="flex items-center gap-1.5 rounded-lg border border-[#4f46e5]/60 bg-[#1a1c34] px-3 py-1.5 text-xs font-semibold text-[#e0e7ff] hover:bg-[#232648] whitespace-nowrap shrink-0"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#f59e0b]" />
              {t.openAiDirector}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileMenuOpen(false)}
          />
          <nav className="relative z-50 flex h-full w-64 flex-col border-r border-[#1e2230] bg-[#0c0d13] p-4">
            <div className="mb-5 flex items-center justify-between">
              <span className="font-display text-sm font-bold text-white">{t.brandTitle}</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded p-1 text-[#94a3b8] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = view === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.id)}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#1c2038] text-white'
                        : 'text-[#94a3b8] hover:bg-[#141724] hover:text-white'
                    }`}
                  >
                    <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#818cf8]' : 'text-[#64748b]'}`} />
                    {item.label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => navigate('saved-projects')}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  view === 'saved-projects'
                    ? 'bg-[#1c2038] text-white'
                    : 'text-[#94a3b8] hover:bg-[#141724] hover:text-white'
                }`}
              >
                <FolderOpen className="h-4 w-4 shrink-0 text-[#64748b]" />
                {t.nav.savedProjects}
              </button>
            </div>
          </nav>
        </div>
      )}

      {/* Main Content Workspace */}
      <main className="min-w-0 flex-1 overflow-x-hidden pb-12">
        {view === 'create-film' && (
          <CreateFilmWizard
            project={activeProject}
            lang={lang}
            step={wizardStep}
            onChangeStep={setWizardStep}
            quality={graphicsQuality}
            onReplaceProject={handleReplaceProject}
            onUpdateProjectMeta={handleUpdateProjectMeta}
            onUpdateScene={handleUpdateScene}
            onUpdateCastMember={handleUpdateCastMember}
            onUpdateAudio={handleUpdateAudio}
            onUpdateSubtitles={handleUpdateSubtitles}
            onUpdateSubtitleStyle={handleUpdateSubtitleStyle}
            onNavigate={navigate}
          />
        )}

        {view === 'scene-studio' && (
          <SceneStudioView
            project={activeProject}
            lang={lang}
            selectedSceneIndex={selectedSceneIndex}
            quality={graphicsQuality}
            onChangeQuality={setGraphicsQuality}
            onSelectSceneIndex={setSelectedSceneIndex}
            onUpdateScene={handleUpdateScene}
            onAddScene={handleAddScene}
            onDeleteScene={handleDeleteScene}
          />
        )}

        {view === 'cast-worlds' && (
          <div>
            <div className="border-b border-[#191d2c] bg-[#0b0c13]">
              <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-2.5 sm:px-6">
                <button
                  type="button"
                  onClick={() => setCastWorldsTab('cast')}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    castWorldsTab === 'cast'
                      ? 'bg-[#4f46e5] text-white'
                      : 'bg-[#131624] text-[#94a3b8] hover:text-white'
                  }`}
                >
                  {lang === 'uz' ? 'Qahramonlar va Tarkib' : 'Characters & Cast'}
                </button>
                <button
                  type="button"
                  onClick={() => setCastWorldsTab('worlds')}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    castWorldsTab === 'worlds'
                      ? 'bg-[#4f46e5] text-white'
                      : 'bg-[#131624] text-[#94a3b8] hover:text-white'
                  }`}
                >
                  {lang === 'uz' ? '5 ta Hikoya Shahri va Qoidalar' : '5 Story Worlds & Lore'}
                </button>
              </div>
            </div>

            {castWorldsTab === 'cast' ? (
              <CharacterEditorView
                project={activeProject}
                lang={lang}
                quality={graphicsQuality}
                onUpdateCharacter={handleUpdateCharacter}
                onUpdateCastMember={handleUpdateCastMember}
              />
            ) : (
              <div className="space-y-2">
                <div className="mx-auto max-w-5xl px-4 pt-6 sm:px-6 lg:px-8">
                  <h2 className="font-display text-lg font-bold text-white">
                    {lang === 'uz' ? '5 ta asosiy Roblox hikoya shahri' : '5 Signature Roblox Story Worlds'}
                  </h2>
                  <p className="mt-1 text-xs text-[#94a3b8]">
                    {lang === 'uz'
                      ? 'Shahar tanlang — barcha sahnalar avtomatik yangi 3D arxitektura va rang muhitiga oʻtadi.'
                      : 'Select a city world to switch all scenes to its signature 3D architecture and palette.'}
                  </p>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                    {PRIMARY_CITIES.map((city) => {
                      const active = activeProject.cityTheme === city.id;
                      return (
                        <button
                          key={city.id}
                          type="button"
                          onClick={() => handleSwitchWorldTheme(city.id)}
                          className={`rounded-xl border p-3.5 text-left transition-colors ${
                            active
                              ? 'border-[#6366f1] bg-[#1a1f38]'
                              : 'border-[#222536] bg-[#11131b] hover:border-[#373d5a]'
                          }`}
                        >
                          <div
                            className="mb-2 h-2 w-full rounded"
                            style={{ background: `linear-gradient(90deg, ${city.skyTop}, ${city.skyHorizon})` }}
                          />
                          <p className="text-sm font-bold text-white">{city.name}</p>
                          <p className="mt-0.5 text-[11px] font-medium text-[#818cf8]">{city.uzLabel}</p>
                          <p className="mt-1.5 line-clamp-2 text-[11px] text-[#94a3b8]">
                            {lang === 'uz' ? city.taglineUz : city.tagline}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <StoryCreatorView
                  project={activeProject}
                  lang={lang}
                  onUpdateStory={handleUpdateStory}
                  onUpdateScene={handleUpdateScene}
                  onAddScene={handleAddScene}
                  onSyncSubtitlesFromScript={handleSyncSubtitlesFromScript}
                />
              </div>
            )}
          </div>
        )}

        {view === 'timeline' && (
          <div>
            <div className="border-b border-[#191d2c] bg-[#0b0c13]">
              <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 px-4 py-2.5 sm:px-6">
                {[
                  { id: 'timeline' as const, label: lang === 'uz' ? 'Master Taymlayn' : 'Master Timeline' },
                  { id: 'script' as const, label: lang === 'uz' ? 'Hikoya Ssenariysi' : 'Story Script' },
                  { id: 'audio' as const, label: lang === 'uz' ? 'Ovoz, AI TTS & Musiqa' : 'Voice, AI TTS & Music' },
                  { id: 'subtitles' as const, label: lang === 'uz' ? 'Subtitr Muharriri' : 'Subtitle Editor' },
                ].map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setTimelineTab(sub.id)}
                    className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      timelineTab === sub.id
                        ? 'bg-[#4f46e5] text-white'
                        : 'bg-[#131624] text-[#94a3b8] hover:text-white'
                    }`}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>
            </div>

            {timelineTab === 'timeline' && (
              <TimelineView
                project={activeProject}
                lang={lang}
                quality={graphicsQuality}
                onMoveScene={handleMoveScene}
                onUpdateScene={handleUpdateScene}
                onDeleteScene={handleDeleteScene}
                onSyncSubtitlesInPlace={handleSyncSubtitlesInPlace}
                onNavigate={navigate}
              />
            )}

            {timelineTab === 'script' && (
              <StoryCreatorView
                project={activeProject}
                lang={lang}
                onUpdateStory={handleUpdateStory}
                onUpdateScene={handleUpdateScene}
                onAddScene={handleAddScene}
                onSyncSubtitlesFromScript={handleSyncSubtitlesFromScript}
              />
            )}

            {timelineTab === 'audio' && (
              <AudioStudioView
                project={activeProject}
                lang={lang}
                onUpdateAudio={handleUpdateAudio}
              />
            )}

            {timelineTab === 'subtitles' && (
              <SubtitleEditorView
                project={activeProject}
                lang={lang}
                quality={graphicsQuality}
                onUpdateSubtitles={handleUpdateSubtitles}
                onUpdateSubtitleStyle={handleUpdateSubtitleStyle}
              />
            )}
          </div>
        )}

        {view === 'export-center' && (
          <ExportCenterView
            project={activeProject}
            lang={lang}
            quality={graphicsQuality}
            capabilities={capabilities}
          />
        )}

        {view === 'saved-projects' && (
          <SavedProjectsView
            projects={projects}
            lang={lang}
            activeProjectId={activeProject.id}
            onSelect={(id) => {
              setActiveId(id);
              setSelectedSceneIndex(0);
            }}
            onDelete={handleDeleteProject}
            onDuplicateNextEpisode={handleDuplicateNextEpisode}
            onImportProject={(imported) => handleCreateProject(normalizeProject(imported))}
            onNavigate={navigate}
          />
        )}
      </main>

      <AiDirectorDrawer
        open={aiDrawerOpen}
        onClose={() => setAiDrawerOpen(false)}
        lang={lang}
        project={activeProject}
        onApplyPatch={handleApplyAssistantPatch}
      />
    </div>
  );
}
