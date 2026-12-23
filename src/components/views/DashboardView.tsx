import React, { useState } from 'react';
import { Copy, Download, Film, FolderOpen, Plus, Trash2, Upload } from 'lucide-react';
import {
  CITIES,
  createProjectFromTemplate,
  formatTimecode,
  getTotalDuration,
  STORY_TEMPLATES,
} from '../../data/presets';
import { exportProjectJson } from '../../services/storage';
import {
  CityId,
  ExportCapabilities,
  StudioLanguage,
  StudioProject,
  StudioSection,
} from '../../types/studio';

interface DashboardViewProps {
  project: StudioProject;
  projects: StudioProject[];
  capabilities: ExportCapabilities | null;
  lang?: StudioLanguage;
  onNavigate: (s: StudioSection) => void;
  onSelectProject: (id: string) => void;
  onCreateProject: (p: StudioProject) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  project,
  projects,
  capabilities,
  lang = 'uz',
  onNavigate,
  onSelectProject,
  onCreateProject,
}) => {
  const totalDur = getTotalDuration(project.scenes);
  const activeCity = CITIES.find((c) => c.id === project.cityTheme) || CITIES[0];

  return (
    <div className="mx-auto max-w-6xl space-y-8 p-4 sm:p-6 lg:p-8">
      {/* Main Hero Banner */}
      <section className="flex flex-col gap-6 border-b border-[#1e2230] pb-8 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-medium tracking-wide text-[#94a3b8]">
            {lang === 'uz'
              ? `Faol loyiha · ${activeCity.name} · Tik video 9:16`
              : `Active episode · ${activeCity.name} · 1080×1920 9:16`}
          </p>
          <h1
            className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl"
            style={{ textWrap: 'balance' }}
          >
            {project.title}
          </h1>
          <p className="text-sm leading-relaxed text-[#a1a8bd]">
            {project.story.cityLaw}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('scene-studio')}
            className="rounded-lg bg-[#4f46e5] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#4338ca] whitespace-nowrap shrink-0"
          >
            {lang === 'uz' ? 'Sahna studiyasini ochish' : 'Open 3D Studio'}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('export-center')}
            className="rounded-lg border border-[#2b2f44] bg-[#141724] px-5 py-2.5 text-sm font-medium text-[#e2e8f0] transition-colors hover:bg-[#1c2032] whitespace-nowrap shrink-0"
          >
            {lang === 'uz' ? 'Video yuklab olish' : 'Export MP4'}
          </button>
        </div>
      </section>

      {/* Episode Metrics Row */}
      <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-[#222536] bg-[#11131b] p-4">
          <p className="text-xs text-[#8b93ab]">
            {lang === 'uz' ? 'Umumiy davomiylik' : 'Total Duration'}
          </p>
          <p className="font-mono-nums mt-1.5 text-2xl font-semibold text-white">
            {formatTimecode(totalDur)}
          </p>
        </div>
        <div className="rounded-xl border border-[#222536] bg-[#11131b] p-4">
          <p className="text-xs text-[#8b93ab]">
            {lang === 'uz' ? 'Tayyor sahnalar' : 'Scenes Ready'}
          </p>
          <p className="font-mono-nums mt-1.5 text-2xl font-semibold text-white">
            {project.scenes.length}
          </p>
        </div>
        <div className="rounded-xl border border-[#222536] bg-[#11131b] p-4">
          <p className="text-xs text-[#8b93ab]">
            {lang === 'uz' ? 'Qahramon darajasi' : 'Hero Level'}
          </p>
          <p className="font-mono-nums mt-1.5 text-2xl font-semibold text-white">
            {lang === 'uz' ? `${project.character.level}-daraja` : `Lv ${project.character.level}`}
          </p>
        </div>
        <div className="rounded-xl border border-[#222536] bg-[#11131b] p-4">
          <p className="text-xs text-[#8b93ab]">
            {lang === 'uz' ? 'Video saqlash holati' : 'Export Status'}
          </p>
          <p className="mt-1.5 text-base font-semibold text-[#c7d2fe]">
            {capabilities?.recommendedMode === 'mp4_webcodecs'
              ? lang === 'uz'
                ? 'MP4 tayyor'
                : 'MP4 Ready'
              : capabilities?.recommendedMode === 'webm_fallback'
              ? lang === 'uz'
                ? 'WebM video'
                : 'WebM Ready'
              : lang === 'uz'
              ? 'Tekshirilmoqda...'
              : 'Checking...'}
          </p>
        </div>
      </section>

      {/* Quick Studio Workflow Links */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-white">
            {lang === 'uz' ? 'Ish bosqichlari' : 'Production workflow'}
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('create-film')}
            className="flex items-center gap-1.5 text-xs font-medium text-[#818cf8] hover:text-[#a5b4fc] whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            {lang === 'uz' ? 'Yangi video' : 'New Episode'}
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(lang === 'uz'
            ? [
                {
                  title: '1. Hikoya muharriri',
                  desc: '"Bu shaharda..." bilan boshlanuvchi oʻzbekcha ssenariy va shahar qonunlarini yozing.',
                  target: 'story-creator' as StudioSection,
                },
                {
                  title: '2. Sahna studiyasi',
                  desc: 'Kamera rakurslari, yorugʻlik, ob-havo, raqiblar va harakatlarni sozlang.',
                  target: 'scene-studio' as StudioSection,
                },
                {
                  title: '3. Qahramon muharriri',
                  desc: 'Kiyimlar, yuz ifodalari, bosh kiyimlar va qahramon kuchlarini tanlang.',
                  target: 'character-editor' as StudioSection,
                },
                {
                  title: '4. Ovoz va musiqa',
                  desc: 'AI ovoz yarating yoki tayyor ovoz fayl yuklang, musiqa va tovush effektlari qoʻshing.',
                  target: 'audio-studio' as StudioSection,
                },
                {
                  title: '5. Subtitr muharriri',
                  desc: 'Oʻzbekcha jumlalarni boʻling, shrift va rang uslubini moslang.',
                  target: 'subtitle-editor' as StudioSection,
                },
                {
                  title: '6. Taymlayn va yuklab olish',
                  desc: 'Sahnalarni tartiblang, toʻliq koʻring va tayyor MP4 video sifatida yuklab oling.',
                  target: 'timeline' as StudioSection,
                },
              ]
            : [
                {
                  title: '1. Story Creator',
                  desc: 'Write Uzbek scenes starting with "Bu shaharda..." and define city rules.',
                  target: 'story-creator' as StudioSection,
                },
                {
                  title: '2. 3D Scene Studio',
                  desc: 'Direct camera shots, lighting, weather, enemies, and character motion.',
                  target: 'scene-studio' as StudioSection,
                },
                {
                  title: '3. Character Editor',
                  desc: 'Customize outfits, facial expressions, weapons, and RPG power levels.',
                  target: 'character-editor' as StudioSection,
                },
                {
                  title: '4. Audio Studio',
                  desc: 'Generate AI narration audio or upload MP3, add music beds, and sync SFX.',
                  target: 'audio-studio' as StudioSection,
                },
                {
                  title: '5. Subtitle Editor',
                  desc: 'Split Uzbek sentences, style contrast, and time every line accurately.',
                  target: 'subtitle-editor' as StudioSection,
                },
                {
                  title: '6. Video Timeline & Export',
                  desc: 'Reorder scenes, preview synchronized playback, and render real MP4.',
                  target: 'timeline' as StudioSection,
                },
              ]
          ).map((item) => (
            <button
              key={item.title}
              type="button"
              onClick={() => onNavigate(item.target)}
              className="group rounded-xl border border-[#222536] bg-[#11131b] p-5 text-left transition-colors hover:border-[#4f46e5]/70 hover:bg-[#151825]"
            >
              <h3 className="font-display text-base font-semibold text-white group-hover:text-[#c7d2fe]">
                {item.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#94a3b8]">{item.desc}</p>
            </button>
          ))}
        </div>
      </section>

      {/* Distinct 3D Cities Gallery */}
      <section className="space-y-4">
        <h2 className="font-display text-lg font-semibold text-white">
          {lang === 'uz' ? 'Mavjud hikoya shaharlari' : 'Available 3D cities'}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {CITIES.map((city) => (
            <div
              key={city.id}
              className="flex flex-col justify-between rounded-xl border border-[#222536] bg-[#11131b] overflow-hidden"
            >
              <div
                className="h-24 w-full"
                style={{
                  background: `linear-gradient(180deg, ${city.skyTop} 0%, ${city.skyHorizon} 100%)`,
                }}
              />
              <div className="space-y-2 p-4">
                <div>
                  <h3 className="font-display text-sm font-semibold text-white">{city.name}</h3>
                  <p className="text-xs text-[#8b93ab]">{city.uzLabel}</p>
                </div>
                <p className="text-xs leading-relaxed text-[#94a3b8]">
                  {lang === 'uz' ? city.taglineUz : city.tagline}
                </p>
                <p className="text-[11px] text-[#7c849d]">
                  {lang === 'uz' ? `Sirli joy: ${city.secretLocation}` : `Secret: ${city.secretLocation}`}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Recent Saved Episodes */}
      {projects.length > 0 && (
        <section className="space-y-3 border-t border-[#1e2230] pt-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-white">
              {lang === 'uz' ? 'Saqlangan qismlar' : 'Saved episodes'}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('saved-projects')}
              className="text-xs font-medium text-[#818cf8] hover:text-[#a5b4fc]"
            >
              {lang === 'uz' ? `Barchasini boshqarish (${projects.length})` : `Manage all (${projects.length})`}
            </button>
          </div>
          <div className="divide-y divide-[#1d2030] rounded-xl border border-[#222536] bg-[#11131b]">
            {projects.slice(0, 4).map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <div>
                  <p className="text-sm font-medium text-white">{p.title}</p>
                  <p className="font-mono-nums text-xs text-[#8b93ab]">
                    {lang === 'uz'
                      ? `${p.story.episodeNumber}-qism · ${p.scenes.length} ta sahna · ${formatTimecode(getTotalDuration(p.scenes))}`
                      : `Ep ${p.story.episodeNumber} · ${p.scenes.length} scenes · ${formatTimecode(getTotalDuration(p.scenes))}`}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectProject(p.id);
                      onNavigate('scene-studio');
                    }}
                    className="rounded-lg border border-[#2b2f44] px-3 py-1.5 text-xs font-medium text-[#e2e8f0] hover:bg-[#1b1e2e] whitespace-nowrap shrink-0"
                  >
                    {lang === 'uz' ? 'Ochish' : 'Open'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const nextEp = p.story.episodeNumber + 1;
                      const cloned: StudioProject = {
                        ...p,
                        id: `proj-${Date.now()}`,
                        title: `${p.title.replace(/\s*\((Nusxa|Copy)\)$/i, '')} (${lang === 'uz' ? 'Nusxa' : 'Copy'})`,
                        createdAt: new Date().toISOString(),
                        updatedAt: new Date().toISOString(),
                        story: { ...p.story, episodeNumber: nextEp },
                        character: { ...p.character },
                        scenes: p.scenes.map((sc, idx) => ({ ...sc, id: `scene-${Date.now()}-${idx}` })),
                        subtitles: p.subtitles.map((sub, idx) => ({ ...sub, id: `sub-${Date.now()}-${idx}` })),
                        audio: {
                          ...p.audio,
                          narrationFileId: null,
                          narrationFileName: null,
                          narrationDuration: 0,
                          customMusicFileId: null,
                          customMusicFileName: null,
                          sfxCues: p.audio.sfxCues.map((c, idx) => ({ ...c, id: `sfx-${Date.now()}-${idx}` })),
                        },
                      };
                      onCreateProject(cloned);
                    }}
                    className="rounded-lg border border-[#2b2f44] px-3 py-1.5 text-xs font-medium text-[#94a3b8] hover:text-white whitespace-nowrap shrink-0"
                  >
                    {lang === 'uz' ? 'Nusxalash' : 'Clone'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

interface NewProjectViewProps {
  lang?: StudioLanguage;
  onCreate: (p: StudioProject) => void;
}

export const NewProjectView: React.FC<NewProjectViewProps> = ({ lang = 'uz', onCreate }) => {
  const [title, setTitle] = useState(STORY_TEMPLATES[0].title);
  const [selectedTemplateId, setSelectedTemplateId] = useState(STORY_TEMPLATES[0].id);
  const [cityOverride, setCityOverride] = useState<CityId>(STORY_TEMPLATES[0].cityTheme);
  const [heroName, setHeroName] = useState('Kamron');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const tpl = STORY_TEMPLATES.find((t) => t.id === selectedTemplateId) || STORY_TEMPLATES[0];
    const p = createProjectFromTemplate(tpl, title);
    p.cityTheme = cityOverride;
    p.character.name = heroName.trim() || 'Kamron';
    if (p.scenes.length > 0 && tpl.cityTheme !== cityOverride) {
      p.scenes[0].cityId = cityOverride;
    }
    onCreate(p);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-8 p-4 sm:p-6 lg:p-8">
      <div className="border-b border-[#1e2230] pb-5">
        <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
          {lang === 'uz' ? 'Yangi video loyiha' : 'New episode project'}
        </h1>
        <p className="mt-1 text-sm text-[#94a3b8]">
          {lang === 'uz'
            ? 'Tik formatdagi (9:16) oʻzbekcha hikoya shablonidan tez boshlang.'
            : 'Start from an Uzbek story template built for 9:16 vertical 3D storytelling.'}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1.5">
            <span className="text-xs font-medium text-[#cbd5e1]">
              {lang === 'uz' ? 'Qism nomi' : 'Episode Title'}
            </span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className="w-full rounded-lg border border-[#2a2e42] bg-[#11131b] px-3.5 py-2.5 text-sm text-white focus:border-[#6366f1] focus:outline-none"
            />
          </label>
          <label className="space-y-1.5">
            <span className="text-xs font-medium text-[#cbd5e1]">
              {lang === 'uz' ? 'Bosh qahramon ismi' : 'Protagonist Name'}
            </span>
            <input
              type="text"
              value={heroName}
              onChange={(e) => setHeroName(e.target.value)}
              required
              className="w-full rounded-lg border border-[#2a2e42] bg-[#11131b] px-3.5 py-2.5 text-sm text-white focus:border-[#6366f1] focus:outline-none"
            />
          </label>
        </div>

        <div className="space-y-3">
          <span className="text-xs font-medium text-[#cbd5e1]">
            {lang === 'uz' ? 'Boshlangʻich shaharni tanlang' : 'Choose Starting City'}
          </span>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {CITIES.map((city) => {
              const active = cityOverride === city.id;
              return (
                <button
                  key={city.id}
                  type="button"
                  onClick={() => setCityOverride(city.id)}
                  className={`rounded-xl border p-3.5 text-left transition-colors ${
                    active
                      ? 'border-[#6366f1] bg-[#191d33]'
                      : 'border-[#222536] bg-[#11131b] hover:border-[#343a54]'
                  }`}
                >
                  <div
                    className="mb-2.5 h-10 w-full rounded-md"
                    style={{ background: `linear-gradient(90deg, ${city.skyTop}, ${city.skyHorizon})` }}
                  />
                  <p className="text-sm font-semibold text-white">{city.name}</p>
                  <p className="text-[11px] text-[#8b93ab]">{city.uzLabel}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-3">
          <span className="text-xs font-medium text-[#cbd5e1]">
            {lang === 'uz' ? 'Tayyor oʻzbekcha hikoya shabloni' : 'Starter Uzbek Story Template'}
          </span>
          <div className="grid gap-3 sm:grid-cols-2">
            {STORY_TEMPLATES.map((tpl) => {
              const active = selectedTemplateId === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => {
                    const prevTpl = STORY_TEMPLATES.find((t) => t.id === selectedTemplateId);
                    setSelectedTemplateId(tpl.id);
                    setCityOverride(tpl.cityTheme);
                    if (!title.trim() || (prevTpl && title === prevTpl.title)) {
                      setTitle(tpl.title);
                    }
                  }}
                  className={`flex flex-col justify-between rounded-xl border p-4 text-left transition-colors ${
                    active
                      ? 'border-[#6366f1] bg-[#191d33]'
                      : 'border-[#222536] bg-[#11131b] hover:border-[#343a54]'
                  }`}
                >
                  <div className="space-y-2">
                    <h3 className="font-display text-sm font-semibold text-white">{tpl.title}</h3>
                    <p className="text-xs leading-relaxed text-[#94a3b8]">{tpl.cityLaw}</p>
                  </div>
                  <p className="font-mono-nums mt-3 text-[11px] text-[#818cf8]">
                    {lang === 'uz'
                      ? `${tpl.scenes.length} ta sahna · ${formatTimecode(getTotalDuration(tpl.scenes))}`
                      : `${tpl.scenes.length} scenes · ${formatTimecode(getTotalDuration(tpl.scenes))}`}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-[#1e2230] pt-5">
          <button
            type="submit"
            className="flex items-center gap-2 rounded-lg bg-[#4f46e5] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#4338ca]"
          >
            <Film className="h-4 w-4" />
            {lang === 'uz' ? 'Qism yaratish' : 'Create Episode'}
          </button>
        </div>
      </form>
    </div>
  );
};

interface SavedProjectsViewProps {
  projects: StudioProject[];
  activeProjectId: string;
  lang?: StudioLanguage;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
  onDuplicateNextEpisode: (p: StudioProject) => void;
  onImportProject: (p: StudioProject) => void;
  onNavigate: (s: StudioSection) => void;
}

export const SavedProjectsView: React.FC<SavedProjectsViewProps> = ({
  projects,
  activeProjectId,
  lang = 'uz',
  onSelect,
  onDelete,
  onDuplicateNextEpisode,
  onImportProject,
  onNavigate,
}) => {
  const [importError, setImportError] = useState<string | null>(null);

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as StudioProject;
      if (!parsed.id || !Array.isArray(parsed.scenes) || parsed.scenes.length === 0) {
        throw new Error(
          lang === 'uz' ? 'Loyiha fayli tuzilishi notoʻgʻri.' : 'Invalid project file structure.'
        );
      }
      parsed.id = `proj-${Date.now()}`;
      parsed.updatedAt = new Date().toISOString();
      onImportProject(parsed);
    } catch (err) {
      setImportError(
        err instanceof Error
          ? err.message
          : lang === 'uz'
          ? 'Loyiha faylini oʻqib boʻlmadi.'
          : 'Failed to read project JSON.'
      );
    }
    e.target.value = '';
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1e2230] pb-5">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">
            {lang === 'uz' ? 'Saqlangan loyihalar' : 'Saved projects'}
          </h1>
          <p className="mt-1 text-sm text-[#94a3b8]">
            {lang === 'uz'
              ? 'Qurilmangizda saqlangan barcha video qismlar va qahramonlarni boshqaring.'
              : 'Reuse characters and progression across multiple episodes stored on this device.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#2b2f44] bg-[#141724] px-3.5 py-2 text-xs font-medium text-[#e2e8f0] hover:bg-[#1d2134] whitespace-nowrap shrink-0">
            <Upload className="h-3.5 w-3.5" />
            {lang === 'uz' ? 'Fayl yuklash' : 'Import JSON'}
            <input type="file" accept="application/json" onChange={handleImport} className="hidden" />
          </label>
          <button
            type="button"
            onClick={() => onNavigate('create-film')}
            className="flex items-center gap-1.5 rounded-lg bg-[#4f46e5] px-4 py-2 text-xs font-semibold text-white hover:bg-[#4338ca] whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            {lang === 'uz' ? 'Yangi video' : 'New Episode'}
          </button>
        </div>
      </div>

      {importError && (
        <div className="rounded-lg border border-red-500/40 bg-red-950/30 px-4 py-2.5 text-xs text-red-200">
          {importError}
        </div>
      )}

      {projects.length === 0 ? (
        <div className="rounded-xl border border-[#222536] bg-[#11131b] p-12 text-center">
          <FolderOpen className="mx-auto h-8 w-8 text-[#64748b]" />
          <p className="mt-3 text-sm font-medium text-white">
            {lang === 'uz' ? 'Hali saqlangan loyihalar yoʻq' : 'No saved episodes yet'}
          </p>
          <p className="mt-1 text-xs text-[#94a3b8]">
            {lang === 'uz'
              ? 'Boshlash uchun birinchi video qismingizni yarating.'
              : 'Create your first episode to begin producing.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {projects.map((p) => {
            const isActive = p.id === activeProjectId;
            return (
              <div
                key={p.id}
                className={`flex flex-col justify-between rounded-xl border p-5 transition-colors ${
                  isActive
                    ? 'border-[#6366f1] bg-[#151829]'
                    : 'border-[#222536] bg-[#11131b]'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-display text-base font-semibold text-white">{p.title}</h3>
                    {isActive && (
                      <span className="text-xs font-medium text-[#a5b4fc] whitespace-nowrap shrink-0">
                        {lang === 'uz' ? 'Faol' : 'Active'}
                      </span>
                    )}
                  </div>
                  <p className="font-mono-nums text-xs text-[#8b93ab]">
                    {lang === 'uz'
                      ? `${p.story.episodeNumber}-qism · ${p.scenes.length} ta sahna · ${formatTimecode(getTotalDuration(p.scenes))} · ${p.character.level}-daraja`
                      : `Episode ${p.story.episodeNumber} · ${p.scenes.length} scenes · ${formatTimecode(getTotalDuration(p.scenes))} · Lv ${p.character.level}`}
                  </p>
                  <p className="line-clamp-2 pt-1 text-xs text-[#94a3b8]">{p.story.cityLaw}</p>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#202436] pt-3.5">
                  <button
                    type="button"
                    onClick={() => {
                      onSelect(p.id);
                      onNavigate('scene-studio');
                    }}
                    className="rounded-lg bg-[#4f46e5] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#4338ca] whitespace-nowrap shrink-0"
                  >
                    {lang === 'uz' ? 'Studiyada ochish' : 'Open Studio'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDuplicateNextEpisode(p)}
                    className="flex items-center gap-1 rounded-lg border border-[#2b2f44] px-3 py-1.5 text-xs font-medium text-[#e2e8f0] hover:bg-[#1e2235] whitespace-nowrap shrink-0"
                  >
                    <Copy className="h-3 w-3" />
                    {lang === 'uz' ? 'Keyingi qism' : 'Next Episode'}
                  </button>
                  <button
                    type="button"
                    onClick={() => exportProjectJson(p)}
                    className="flex items-center gap-1 rounded-lg border border-[#2b2f44] px-3 py-1.5 text-xs font-medium text-[#94a3b8] hover:text-white whitespace-nowrap shrink-0"
                  >
                    <Download className="h-3 w-3" />
                    {lang === 'uz' ? 'Zaxira nusxa' : 'Backup'}
                  </button>
                  {projects.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDelete(p.id)}
                      className="ml-auto rounded-lg border border-[#2b2f44] p-1.5 text-[#94a3b8] hover:border-red-500/40 hover:text-red-300"
                      aria-label={lang === 'uz' ? 'Loyihani oʻchirish' : 'Delete project'}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

