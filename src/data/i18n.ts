import { StudioLanguage } from '../types/studio';

export function optLabel(
  item: { label: string; labelUz?: string },
  lang: StudioLanguage
): string {
  return lang === 'uz' ? item.labelUz || item.label : item.label;
}

export function optHint(
  item: { hint?: string; hintUz?: string },
  lang: StudioLanguage
): string {
  return (lang === 'uz' ? item.hintUz || item.hint : item.hint) || '';
}

export function optDesc(
  item: { desc?: string; descUz?: string },
  lang: StudioLanguage
): string {
  return (lang === 'uz' ? item.descUz || item.desc : item.desc) || '';
}

export const UI_COPY: Record<StudioLanguage, {
  brandTitle: string;
  nav: {
    createFilm: string;
    sceneStudio: string;
    castWorlds: string;
    timeline: string;
    exportCenter: string;
    savedProjects: string;
  };
  ctaCreateFilm: string;
  aiDirector: string;
  openAiDirector: string;
  beginnerSteps: {
    step1: string;
    step2: string;
    step3: string;
    step4: string;
    step5: string;
    step6: string;
    step7: string;
    step8: string;
  };
  wizard: {
    ideaLabel: string;
    ideaPlaceholder: string;
    quickIdeas: string;
    worldLabel: string;
    durationLabel: string;
    styleLabel: string;
    generateBtn: string;
    generatingBtn: string;
    loadTemplateBtn: string;
    nextStep: string;
    prevStep: string;
    ruleBadge: string;
    castHeading: string;
    scenesHeading: string;
    stageHeading: string;
    audioHeading: string;
    subtitlesHeading: string;
    exportHeading: string;
    ttsGenerateBtn: string;
    ttsGeneratingBtn: string;
    ttsVoiceLabel: string;
    uploadVoiceBtn: string;
    autoSubBtn: string;
    exportMp4Btn: string;
  };
  aiAssistant: {
    title: string;
    subtitle: string;
    placeholder: string;
    send: string;
    applyPatch: string;
    applied: string;
    quickChips: string[];
  };
  common: {
    save: string;
    saved: string;
    play: string;
    pause: string;
    restart: string;
    scene: string;
    scenes: string;
    seconds: string;
    hero: string;
    addScene: string;
    duplicate: string;
    delete: string;
    location: string;
    camera: string;
    weather: string;
    timeOfDay: string;
    animation: string;
    expression: string;
  };
}> = {
  uz: {
    brandTitle: 'NOVA ROBLOX STUDIO',
    nav: {
      createFilm: 'Video yaratish',
      sceneStudio: 'Sahna studiyasi',
      castWorlds: 'Qahramon va shahar',
      timeline: 'Taymlayn',
      exportCenter: 'Video yuklash',
      savedProjects: 'Loyihalar',
    },
    ctaCreateFilm: 'VIDEO YARATISH',
    aiDirector: 'AI Rejissor',
    openAiDirector: 'AI Yordamchi',
    beginnerSteps: {
      step1: '1. Gʻoya',
      step2: '2. Shahar va vaqt',
      step3: '3. Qahramonlar',
      step4: '4. Sahnalar',
      step5: '5. 3D kamera',
      step6: '6. Ovoz va musiqa',
      step7: '7. Subtitr',
      step8: '8. Tayyor video',
    },
    wizard: {
      ideaLabel: 'Video gʻoyangizni yozing (yoki tayyor mavzuni tanlang)',
      ideaPlaceholder: 'Masalan: Bu shaharda har bir yolgʻon aytgan odamning koʻkragidagi soat kamayadi. Kamron esa...',
      quickIdeas: 'Mashhur mavzular',
      worldLabel: 'Roblox hikoya shahrini tanlang',
      durationLabel: 'Video davomiyligi',
      styleLabel: 'Yorugʻlik va muhit uslubi',
      generateBtn: 'AI bilan toʻliq film rejasini yaratish',
      generatingBtn: 'AI hikoya, qahramonlar va sahnalarni tuzmoqda...',
      loadTemplateBtn: 'Tayyor oʻzbekcha shablonni yuklash',
      nextStep: 'Keyingi qadam',
      prevStep: 'Oldingi qadam',
      ruleBadge: 'Har bir hikoya 1-sahnada "Bu shaharda..." bilan boshlanadi',
      castHeading: 'Hikoya qahramonlari tarkibi (har biri oʻziga xos)',
      scenesHeading: 'Sahnalar ketma-ketligi va ssenariy',
      stageHeading: '3D sahna, joylashuv va kamera rakursi',
      audioHeading: 'Ovozli hikoya (AI ovoz yoki fayl yuklash) va musiqa',
      subtitlesHeading: 'Avtomatik subtitrlar va qisqa video uslubi',
      exportHeading: 'Toʻliq koʻrish va tayyor MP4 video yuklab olish',
      ttsGenerateBtn: 'AI bilan oʻzbekcha ovoz yaratish',
      ttsGeneratingBtn: 'Ovoz yozilmoqda...',
      ttsVoiceLabel: 'Hikoyachi ovozi',
      uploadVoiceBtn: 'Tayyor ovoz fayl yuklash (MP3 / WAV)',
      autoSubBtn: 'Ssenariydan avtomatik subtitr tuzish',
      exportMp4Btn: 'Haqiqiy MP4 video yaratish',
    },
    aiAssistant: {
      title: 'AI Rejissor Yordamchisi',
      subtitle: 'Ssenariy, kamera, tezlik va qiziqarlilikni bir tugma bilan yaxshilang',
      placeholder: 'Masalan: Sahnalar tezroq boʻlsin, kamerani yaqinlashtir...',
      send: 'Yuborish',
      applyPatch: 'Oʻzgarishlarni qoʻllash',
      applied: 'Qoʻllandi',
      quickChips: [
        'Sahnalarni tezroq va qiziqroq qil',
        'Kamerani qahramonga yaqinlashtir',
        'Sirli burilishni kuchaytir',
        'Oxiriga kuchli davom qoʻsh',
      ],
    },
    common: {
      save: 'Saqlash',
      saved: 'Saqlandi',
      play: 'Ijro etish',
      pause: 'Toʻxtatish',
      restart: 'Boshidan',
      scene: 'Sahna',
      scenes: 'Sahnalar',
      seconds: 'soniya',
      hero: 'Qahramon',
      addScene: 'Sahna qoʻshish',
      duplicate: 'Nusxalash',
      delete: 'Oʻchirish',
      location: 'Joylashuv',
      camera: 'Kamera rakursi',
      weather: 'Ob-havo',
      timeOfDay: 'Kun vaqti',
      animation: 'Harakat',
      expression: 'Yuz ifodasi',
    },
  },
  en: {
    brandTitle: 'NOVA ROBLOX STUDIO',
    nav: {
      createFilm: 'Create Film',
      sceneStudio: 'Scene Studio',
      castWorlds: 'Cast & Worlds',
      timeline: 'Timeline',
      exportCenter: 'Export',
      savedProjects: 'Projects',
    },
    ctaCreateFilm: 'CREATE MY FILM',
    aiDirector: 'AI Director',
    openAiDirector: 'AI Assistant',
    beginnerSteps: {
      step1: '1. Idea',
      step2: '2. World & Length',
      step3: '3. AI Script',
      step4: '4. Scene Plan',
      step5: '5. 3D Cameras',
      step6: '6. Voice & Audio',
      step7: '7. Subtitles',
      step8: '8. Export MP4',
    },
    wizard: {
      ideaLabel: 'Describe your story idea (or pick a starter hook)',
      ideaPlaceholder: 'Example: In this city, every time someone tells a lie their chest clock drops by 1 minute...',
      quickIdeas: 'Popular Story Hooks',
      worldLabel: 'Choose your Roblox story world',
      durationLabel: 'Target film length',
      styleLabel: 'Visual mood & lighting',
      generateBtn: 'Generate Full Film Plan with AI',
      generatingBtn: 'AI is crafting story, distinct cast, and scenes...',
      loadTemplateBtn: 'Load Built-in Uzbek Story Template',
      nextStep: 'Next Step',
      prevStep: 'Back',
      ruleBadge: 'Scene 1 automatically opens with the classic "Bu shaharda..." hook',
      castHeading: 'Distinct Cast Roster (every character sculpted uniquely)',
      scenesHeading: 'Scene-by-Scene Script & Dramatic Arc',
      stageHeading: '3D Stage, District & Camera Angles',
      audioHeading: 'Narration (AI Voice or MP3 Upload) & Music',
      subtitlesHeading: 'Synchronized Viral Subtitles',
      exportHeading: 'Full Film Preview & Real MP4 Export',
      ttsGenerateBtn: 'Generate AI Narration Voice',
      ttsGeneratingBtn: 'Synthesizing voice...',
      ttsVoiceLabel: 'Narrator Voice',
      uploadVoiceBtn: 'Upload MP3 / WAV Narration',
      autoSubBtn: 'Auto-Generate Subtitles from Script',
      exportMp4Btn: 'Render & Download MP4',
    },
    aiAssistant: {
      title: 'AI Director Assistant',
      subtitle: 'Refine pacing, camera framing, hooks, and narration in one click',
      placeholder: 'Ask e.g. Make scenes faster, use closer hero shots...',
      send: 'Send',
      applyPatch: 'Apply Changes',
      applied: 'Applied',
      quickChips: [
        'Make pacing faster and punchier',
        'Use tighter closeup & medium camera shots',
        'Boost mystery twist in mid scenes',
        'Add a stronger ending hook',
      ],
    },
    common: {
      save: 'Save',
      saved: 'Saved',
      play: 'Play',
      pause: 'Pause',
      restart: 'Restart',
      scene: 'Scene',
      scenes: 'Scenes',
      seconds: 'sec',
      hero: 'Hero',
      addScene: 'Add Scene',
      duplicate: 'Duplicate',
      delete: 'Delete',
      location: 'Location',
      camera: 'Camera Angle',
      weather: 'Weather',
      timeOfDay: 'Time of Day',
      animation: 'Animation',
      expression: 'Expression',
    },
  },
};
