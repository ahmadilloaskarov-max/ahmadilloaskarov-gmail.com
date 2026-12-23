import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Module-scope Gemini API clients (official @google/genai Interactions API)
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const SCENE_COUNT_BY_DURATION: Record<number, number> = {
  30: 6,
  60: 10,
  120: 16,
  300: 24,
  600: 30,
};

function getSceneTargetCount(durationSec: number): number {
  if (SCENE_COUNT_BY_DURATION[durationSec]) return SCENE_COUNT_BY_DURATION[durationSec];
  if (durationSec <= 40) return 6;
  if (durationSec <= 80) return 10;
  if (durationSec <= 160) return 16;
  if (durationSec <= 380) return 24;
  return 30;
}

function mapGeminiError(err: unknown, lang: 'uz' | 'en' = 'uz') {
  const msg = err instanceof Error ? err.message : String(err);
  const statusMatch = msg.match(/\b(400|401|403|404|429|500|502|503)\b/);
  const status = statusMatch ? Number(statusMatch[1]) : 500;
  const missingKey = !process.env.GEMINI_API_KEY || /api[_ ]?key/i.test(msg);

  if (missingKey || status === 401 || status === 403) {
    return {
      status: 503,
      body: {
        error: lang === 'uz'
          ? 'GEMINI_API_KEY sozlanmagan yoki yaroqsiz.'
          : 'GEMINI_API_KEY is missing or invalid.',
        code: 'MISSING_OR_INVALID_API_KEY',
        hintUz: 'AI Studio Sozlamalar -> Secrets boʻlimida GEMINI_API_KEY ni qoʻshing yoki tayyor shablondan foydalaning.',
        hintEn: 'Configure GEMINI_API_KEY in AI Studio Settings -> Secrets, or load a built-in template.',
      },
    };
  }
  if (status === 429) {
    return {
      status: 429,
      body: {
        error: lang === 'uz'
          ? 'Gemini AI soʻrovlar limiti tugadi. Biroz kutib qayta urining.'
          : 'Gemini AI rate limit reached. Please wait a moment and try again.',
        code: 'RATE_LIMITED',
        hintUz: '15–30 soniya kuting yoki tayyor hikoya shablonini yuklang.',
        hintEn: 'Wait 15–30 seconds and retry, or load a built-in template.',
      },
    };
  }
  return {
    status: status >= 400 && status < 600 ? status : 500,
    body: {
      error: msg || (lang === 'uz' ? 'AI xizmatida xatolik yuz berdi.' : 'AI service error.'),
      code: 'GEMINI_REQUEST_FAILED',
      hintUz: 'Qaytadan urinib koʻring yoki tayyor shablondan boshlang.',
      hintEn: 'Please retry or start with a built-in template.',
    },
  };
}

const PLAN_FILM_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    cityTheme: {
      type: 'string',
      enum: ['blogger', 'vaqt', 'mashhur', 'pul', 'sirli'],
    },
    story: {
      type: 'object',
      properties: {
        cityLaw: { type: 'string' },
        mysteryHook: { type: 'string' },
        twistNote: { type: 'string' },
        endingHook: { type: 'string' },
        episodeNumber: { type: 'number' },
      },
      required: ['cityLaw', 'mysteryHook', 'twistNote', 'endingHook', 'episodeNumber'],
    },
    cast: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          role: { type: 'string', enum: ['hero', 'ally', 'antagonist', 'elder', 'authority'] },
          name: { type: 'string' },
          skinColor: { type: 'string' },
          jacketColor: { type: 'string' },
          shirtColor: { type: 'string' },
          pantsColor: { type: 'string' },
          shoeColor: { type: 'string' },
          hairColor: { type: 'string' },
          accentColor: { type: 'string' },
          hairStyle: {
            type: 'string',
            enum: ['spiky', 'swept', 'hood', 'crown', 'short_fade', 'blogger_wave', 'elder_bun', 'cap_backwards'],
          },
          bodyType: {
            type: 'string',
            enum: ['slim_teen', 'hero_athletic', 'tall_exec', 'compact_elder', 'sturdy_heavy'],
          },
          outfitStyle: {
            type: 'string',
            enum: ['street_hoodie', 'blogger_blazer', 'cozy_cardigan', 'city_coat', 'hero_jacket', 'tracksuit'],
          },
          outfitPattern: {
            type: 'string',
            enum: ['solid', 'gingham', 'striped', 'chapan', 'suit', 'school_crest'],
          },
          headgear: {
            type: 'string',
            enum: ['none', 'chef_toque', 'police_cap', 'uzbek_doppi', 'headscarf', 'blindfold', 'crown', 'cap_backwards', 'headphones'],
          },
          chestBadge: {
            type: 'string',
            enum: ['none', 'timer_12', 'speed_10', 'vip_50k', 'dollar_tag'],
          },
          facePreset: {
            type: 'string',
            enum: ['youth_bright', 'dad_mustache', 'mom_glam', 'grandma_warm', 'cool_gamer', 'creepy_chef', 'strict_officer'],
          },
          expression: {
            type: 'string',
            enum: ['calm', 'determined', 'shocked', 'angry', 'smile', 'awakened'],
          },
        },
        required: [
          'role',
          'name',
          'skinColor',
          'jacketColor',
          'shirtColor',
          'pantsColor',
          'shoeColor',
          'hairColor',
          'accentColor',
          'hairStyle',
          'bodyType',
          'outfitStyle',
          'outfitPattern',
          'headgear',
          'chestBadge',
          'facePreset',
          'expression',
        ],
      },
    },
    scenes: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          narrationText: { type: 'string' },
          whyHappens: { type: 'string' },
          heroReaction: { type: 'string' },
          duration: { type: 'number' },
          cityId: { type: 'string', enum: ['blogger', 'vaqt', 'mashhur', 'pul', 'sirli'] },
          locationMode: { type: 'string', enum: ['exterior', 'interior', 'rooftop', 'plaza', 'mahalla_table'] },
          timeOfDay: { type: 'string', enum: ['day', 'sunset', 'night', 'midnight', 'storm'] },
          weather: { type: 'string', enum: ['none', 'rain', 'snow', 'embers', 'ash'] },
          cameraPreset: {
            type: 'string',
            enum: [
              'wide_establishing',
              'closeup_hero',
              'medium_shot',
              'over_the_shoulder',
              'low_hero',
              'orbit_dramatic',
              'chase_run',
              'top_reveal',
              'dynamic_zoom',
              'battle_split',
            ],
          },
          animation: {
            type: 'string',
            enum: ['idle', 'walk', 'run', 'jump', 'turn', 'look_around', 'talk', 'dodge', 'sit', 'fall', 'fight', 'react_shock', 'use_ability', 'awaken'],
          },
          expression: {
            type: 'string',
            enum: ['calm', 'determined', 'shocked', 'angry', 'smile', 'awakened'],
          },
          enemyType: { type: 'string', enum: ['none', 'shadow_golem', 'frost_sentinel', 'sand_warden'] },
          vfxEffect: {
            type: 'string',
            enum: ['none', 'energy_aura', 'magic_particles', 'smoke', 'explosion', 'lightning', 'energy_wave', 'portal', 'ability_burst'],
          },
          transition: { type: 'string', enum: ['fade_black', 'flash_blue', 'cut', 'zoom_fade'] },
          showLevelBanner: { type: 'boolean' },
          levelBannerText: { type: 'string' },
          hudPriceOrTag: { type: 'string' },
          npcPanic: { type: 'boolean' },
          castOnStage: { type: 'number' },
        },
        required: [
          'title',
          'narrationText',
          'whyHappens',
          'heroReaction',
          'duration',
          'cityId',
          'locationMode',
          'timeOfDay',
          'weather',
          'cameraPreset',
          'animation',
          'expression',
          'enemyType',
          'vfxEffect',
          'transition',
          'showLevelBanner',
          'levelBannerText',
          'hudPriceOrTag',
          'npcPanic',
          'castOnStage',
        ],
      },
    },
  },
  required: ['title', 'cityTheme', 'story', 'cast', 'scenes'],
};

const ASSISTANT_SCHEMA = {
  type: 'object',
  properties: {
    reply: { type: 'string' },
    patchTitle: { type: 'string' },
    cityLaw: { type: 'string' },
    endingHook: { type: 'string' },
    sceneUpdates: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          sceneIndex: { type: 'number' },
          title: { type: 'string' },
          narrationText: { type: 'string' },
          duration: { type: 'number' },
          cameraPreset: { type: 'string' },
          animation: { type: 'string' },
          expression: { type: 'string' },
          locationMode: { type: 'string' },
          timeOfDay: { type: 'string' },
          weather: { type: 'string' },
          vfxEffect: { type: 'string' },
        },
        required: ['sceneIndex'],
      },
    },
  },
  required: ['reply'],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      hasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  app.post('/api/ai/plan-film', async (req, res) => {
    const {
      idea = '',
      cityId = 'sirli',
      durationSec = 60,
      visualStyle = 'cinematic_uzbek',
      lang = 'uz',
    } = req.body ?? {};

    if (!process.env.GEMINI_API_KEY) {
      const mapped = mapGeminiError(new Error('Missing GEMINI_API_KEY'), lang);
      res.status(mapped.status).json(mapped.body);
      return;
    }

    const sceneCount = getSceneTargetCount(Number(durationSec) || 60);
    const avgSec = Math.max(3, Math.round((Number(durationSec) || 60) / sceneCount));

    const systemInstruction = [
      'You are NOVA STUDIO Film Director, creating cinematic Roblox-style 3D animated storytelling videos.',
      'MANDATORY STORYTELLING RULES:',
      '- Keep the language natural, simple, vivid, and gripping for young Uzbek YouTube Shorts / Reels / TikTok audiences (or clean English if lang=en, while STILL honoring the classic opening hook).',
      '- When lang is "uz", write EVERY story field (title, story.cityLaw, story.mysteryHook, story.twistNote, story.endingHook, scene title, narrationText, whyHappens, heroReaction, levelBannerText, hudPriceOrTag) in clean Uzbek Latin script using proper letters oʻ, gʻ, sh, ch (never Cyrillic, never English jargon).',
      '- If lang is "uz", Scene 1 narrationText MUST start literally with "Bu shaharda..." (or "Bu shaharchada...").',
      '- If lang is "en", Scene 1 narrationText MUST start literally with "In this city..." and keep the same mysterious law premise.',
      '- Create 4 to 5 visually DISTINCT characters in cast (different bodyType, facePreset, headgear, outfitStyle, hairStyle, and vibrant hex colors) — never duplicate the same character look.',
      '- Build a complete narrative arc across all requested scenes: Opening Law -> Hero Daily Struggle -> Inciting Incident / Strange Event -> Investigation & Clues -> Twist & Betrayal -> Climax Confrontation -> Resolution & Cliffhanger Hook ("Obuna boʻling, izoh qoldiring!").',
      `- Generate exactly ${sceneCount} scenes with average duration ~${avgSec}s each so the total equals ~${durationSec}s.`,
      '- Use varied locationMode (exterior, plaza, interior, rooftop, mahalla_table) and dynamic cameraPreset angles.',
      '- Hex colors must be valid 6-digit hex strings like #2563eb.',
    ].join('\n');

    const userPrompt = [
      `Language: ${lang}`,
      `Target World Theme: ${cityId}`,
      `Visual Style Mood: ${visualStyle}`,
      `Target Duration Seconds: ${durationSec} (${sceneCount} scenes)`,
      `User Film Idea: ${String(idea).trim() || 'Bu shaharda har bir yolgʻon aytgan odamning koʻkragidagi soat 1 daqiqaga kamayadi — Kamron esa nolga tushib qoladi.'}`,
    ].join('\n');

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: userPrompt,
        system_instruction: systemInstruction,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: PLAN_FILM_SCHEMA,
        },
      });

      const raw = interaction.output_text ?? '';
      const parsed = JSON.parse(raw);

      // Enforce mandatory opening phrase if model drifted slightly
      if (Array.isArray(parsed.scenes) && parsed.scenes.length > 0) {
        const firstNarration = String(parsed.scenes[0].narrationText || '').trim();
        if (lang === 'uz' && !/^bu shahar/i.test(firstNarration)) {
          parsed.scenes[0].narrationText = `Bu shaharda ${firstNarration.charAt(0).toLowerCase()}${firstNarration.slice(1)}`;
        } else if (lang === 'en' && !/^in this city/i.test(firstNarration)) {
          parsed.scenes[0].narrationText = `In this city, ${firstNarration.charAt(0).toLowerCase()}${firstNarration.slice(1)}`;
        }
      }

      res.json({ ok: true, plan: parsed });
    } catch (err) {
      console.error('[AI plan-film error]', err);
      const mapped = mapGeminiError(err, lang);
      res.status(mapped.status).json(mapped.body);
    }
  });

  app.post('/api/ai/assistant', async (req, res) => {
    const {
      message = '',
      lang = 'uz',
      projectSummary = {},
    } = req.body ?? {};

    if (!process.env.GEMINI_API_KEY) {
      const mapped = mapGeminiError(new Error('Missing GEMINI_API_KEY'), lang);
      res.status(mapped.status).json(mapped.body);
      return;
    }

    if (!String(message).trim()) {
      res.status(400).json({
        error: lang === 'uz' ? 'Xabar matni boʻsh boʻlmasligi kerak.' : 'Message is required.',
      });
      return;
    }

    const systemInstruction = [
      'You are the NOVA ROBLOX STUDIO AI Director Assistant.',
      `Always reply in ${lang === 'uz' ? 'simple, friendly Uzbek Latin script (using proper oʻ, gʻ, sh, ch letters; no English technical jargon)' : 'concise, friendly English'}.`,
      'Help the user improve pacing, story hooks, camera angles, lighting, or narration in their 3D Roblox film.',
      'If the user asks to tweak scenes (e.g. faster, closer camera, dramatic, change narration), include concrete sceneUpdates with 0-based sceneIndex values matching the current scenes.',
      'Valid cameraPreset: wide_establishing, closeup_hero, medium_shot, over_the_shoulder, low_hero, orbit_dramatic, chase_run, top_reveal, dynamic_zoom, battle_split.',
      'Valid animation: idle, walk, run, jump, turn, look_around, talk, dodge, sit, fall, fight, react_shock, use_ability, awaken.',
      'Valid locationMode: exterior, interior, rooftop, plaza, mahalla_table.',
      'Valid timeOfDay: day, sunset, night, midnight, storm.',
    ].join('\n');

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: `Current project snapshot:\n${JSON.stringify(projectSummary).slice(0, 8000)}\n\nUser request: ${message}`,
        system_instruction: systemInstruction,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: ASSISTANT_SCHEMA,
        },
      });

      const raw = interaction.output_text ?? '';
      const parsed = JSON.parse(raw);
      res.json({ ok: true, result: parsed });
    } catch (err) {
      console.error('[AI assistant error]', err);
      const mapped = mapGeminiError(err, lang);
      res.status(mapped.status).json(mapped.body);
    }
  });

  app.post('/api/ai/tts', async (req, res) => {
    const {
      text = '',
      voice = 'Puck',
      style = 'Energetic, clear, suspenseful animated storyteller in natural Uzbek cadence',
      lang = 'uz',
    } = req.body ?? {};

    if (!process.env.GEMINI_API_KEY) {
      const mapped = mapGeminiError(new Error('Missing GEMINI_API_KEY'), lang);
      res.status(mapped.status).json(mapped.body);
      return;
    }

    const cleanText = String(text).trim();
    if (!cleanText) {
      res.status(400).json({
        error: lang === 'uz' ? 'Ovoz chiqarish uchun hikoya matni boʻsh.' : 'Narration text is empty.',
      });
      return;
    }

    const allowedVoices = new Set(['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr']);
    const safeVoice = allowedVoices.has(voice) ? voice : 'Puck';

    try {
      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.8-flash-lite-tts',
        input: [
          {
            type: 'text',
            text: cleanText.slice(0, 4500),
            annotations: [{ type: 'speech_metadata', style: String(style).slice(0, 220) }],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [{ voice: safeVoice }],
        },
        store: false,
      });

      const audioBase64 = interaction.output_audio?.data;
      if (!audioBase64) {
        res.status(502).json({
          error: lang === 'uz' ? 'TTS audio maʼlumoti qaytmadi.' : 'No audio returned from Gemini TTS.',
          code: 'EMPTY_AUDIO',
        });
        return;
      }

      res.json({
        ok: true,
        mimeType: 'audio/wav',
        audioBase64,
        voice: safeVoice,
      });
    } catch (err) {
      console.error('[AI tts error]', err);
      const mapped = mapGeminiError(err, lang);
      res.status(mapped.status).json(mapped.body);
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NOVA ROBLOX STUDIO server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
