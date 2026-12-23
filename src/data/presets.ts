import {
  AbilityId,
  AccessoryType,
  BodyType,
  CameraPreset,
  CharacterAnimation,
  CharacterConfig,
  ChestBadgeType,
  CityId,
  EnemyType,
  FacePreset,
  FacialExpression,
  HairStyle,
  HeadgearType,
  LocationMode,
  MusicMood,
  OutfitPattern,
  OutfitStyle,
  SceneItem,
  SecondaryAnimation,
  SecondaryCastId,
  SfxType,
  StudioProject,
  SubtitleItem,
  SubtitleTheme,
  TimeOfDay,
  WalkStyle,
  WeatherType,
} from '../types/studio';

export interface CityMetadata {
  id: CityId;
  name: string;
  uzLabel: string;
  tagline: string;
  taglineUz: string;
  skyTop: string;
  skyHorizon: string;
  accentHex: string;
  architecture: string;
  secretLocation: string;
  isPrimary?: boolean;
}

export const CITIES: CityMetadata[] = [
  {
    id: 'blogger',
    name: 'Bloggerlar Shahri',
    uzLabel: 'Obunachi va Aktivlik Shahri',
    tagline: 'Bright sunlit creator boulevard, 50K LED billboards, VIP cafes, apartments, and rooftop studios.',
    taglineUz: '50K ekranlar, zamonaviy kafelar, uylar va tom studiyali gavjum bloggerlar shahri.',
    skyTop: '#0284c7',
    skyHorizon: '#bae6fd',
    accentHex: '#f43f5e',
    architecture: 'Modern glass cafes & 50K LED plazas',
    secretLocation: 'Yashirin Nolinchi Studiya',
    isPrimary: true,
  },
  {
    id: 'vaqt',
    name: 'Vaqt Shahri',
    uzLabel: 'Soat va Tezlik Shahri',
    tagline: 'Monumental clock towers, glowing hourglass arches, green speed courts, and split sun/night districts.',
    taglineUz: 'Ulkan soat minoralari, qum soat maydonlari, tezlik chiziqlari va sirli vaqt darvozasi.',
    skyTop: '#0f766e',
    skyHorizon: '#99f6e4',
    accentHex: '#f59e0b',
    architecture: 'Clock towers & sunlit regulator plazas',
    secretLocation: 'Markaziy Vaqt Minorasi',
    isPrimary: true,
  },
  {
    id: 'mashhur',
    name: 'Mashhurlar Shahri',
    uzLabel: 'Qizil Gilam va Akademiya',
    tagline: 'Red-carpet celebrity plaza, PIZZA & BOOKS avenue, fairytale academy gates, and police cruisers.',
    taglineUz: 'Qizil gilam sahnalari, PIZZA va BOOKS do‘konlari, saroy darvozasi va politsiya ko‘chasi.',
    skyTop: '#4c1d95',
    skyHorizon: '#fbcfe8',
    accentHex: '#ec4899',
    architecture: 'Celebrity avenues & grand academy gates',
    secretLocation: 'Yulduzlar Sahna Zali',
    isPrimary: true,
  },
  {
    id: 'pul',
    name: 'Pul Shahri',
    uzLabel: 'Oltin Bank va Tungi Kottejlar',
    tagline: 'Golden vault skyscrapers, $12,000 floating price tags, luxury malls, and warm-lit suburban cottages.',
    taglineUz: 'Oltin bank minoralari, narx yorliqlari, hashamatli do‘konlar va issiq chiroqli uylar.',
    skyTop: '#0f172a',
    skyHorizon: '#1e3a8a',
    accentHex: '#eab308',
    architecture: 'Golden banks & warm-lit picket cottages',
    secretLocation: 'Oltin G‘azna Zali',
    isPrimary: true,
  },
  {
    id: 'sirli',
    name: 'Sirli Shahar',
    uzLabel: 'Ikki Portal va Mahalla Choyxonasi',
    tagline: 'Snowy alpine plaza with Red Balloon vs Frosted Ice portals, plus warm Uzbek Mahalla tea courtyard.',
    taglineUz: 'Qorli ikki sirli eshik maydoni, tog‘lar va ko‘k gumbazli mahalla xontaxtasi.',
    skyTop: '#0e4a7b',
    skyHorizon: '#7dd3fc',
    accentHex: '#ef4444',
    architecture: 'Twin portals & Uzbek Mahalla pavilion',
    secretLocation: 'Qizil Sharli va Muzli Portallar',
    isPrimary: true,
  },
  {
    id: 'sohil',
    name: 'Sohil Quyosh Shahri',
    uzLabel: 'Oltin Port Shahri',
    tagline: 'Terraced sunlit buildings, harbor water, boardwalk palms, and lantern docks.',
    taglineUz: 'Quyoshli dengiz bo‘yi, palma ko‘chalari va mayoq porti.',
    skyTop: '#1d4ed8',
    skyHorizon: '#f59e0b',
    accentHex: '#f59e0b',
    architecture: 'Coastal ivory terraces',
    secretLocation: 'Eski Mayoq Sirli Xonasi',
  },
  {
    id: 'muz',
    name: "Muz Qal'a",
    uzLabel: 'Soat va Qor Shahri',
    tagline: 'Crystal alpine spires, frozen river canal, warm amber lamps, and aurora skies.',
    taglineUz: 'Muz qalʼa, qorli archazor va muzlagan soat minorasi.',
    skyTop: '#0e4a7b',
    skyHorizon: '#7dd3fc',
    accentHex: '#38bdf8',
    architecture: 'Nordic crystal towers',
    secretLocation: 'Muzlagan Soat Minorasi',
  },
  {
    id: 'qum',
    name: 'Qadimiy Qum Shahri',
    uzLabel: 'Oltin Bozor Shahri',
    tagline: 'Sandstone canyon monoliths, domed bazaars, golden plaza, and floating sun ring.',
    taglineUz: 'Qumtosh gumbazli bozorlar va quyosh xalqasi.',
    skyTop: '#b45309',
    skyHorizon: '#fde68a',
    accentHex: '#fb923c',
    architecture: 'Carved desert arches',
    secretLocation: 'Qadimiy Quyosh Xalqasi',
  },
  {
    id: 'zulmat',
    name: 'Zulmat Mega-Shahri',
    uzLabel: 'Soya va Neon Shahri',
    tagline: 'Neon skyscrapers, skybridges, elevated monorail, and subterranean rune gate.',
    taglineUz: 'Neon osmono‘par binolar va yer ostki sirli xona.',
    skyTop: '#1e1b4b',
    skyHorizon: '#4338ca',
    accentHex: '#6366f1',
    architecture: 'Stepped cyber skyscrapers',
    secretLocation: 'Yer Ostki Sirli Darvoza',
  },
];

export const PRIMARY_CITIES = CITIES.filter((c) => c.isPrimary);

export const DURATION_PRESETS: { seconds: number; labelUz: string; labelEn: string; scenesHint: string; scenesHintUz: string }[] = [
  { seconds: 30, labelUz: '30 soniya (Tezkor Shorts)', labelEn: '30 sec (Fast Short)', scenesHint: '6 scenes', scenesHintUz: '6 ta sahna' },
  { seconds: 60, labelUz: '60 soniya (Ommabop Reels)', labelEn: '60 sec (Viral Reel)', scenesHint: '10 scenes', scenesHintUz: '10 ta sahna' },
  { seconds: 120, labelUz: '2 daqiqa (Toʻliq qism)', labelEn: '2 min (Episode)', scenesHint: '16 scenes', scenesHintUz: '16 ta sahna' },
  { seconds: 300, labelUz: '5 daqiqa (Katta hikoya)', labelEn: '5 min (Feature)', scenesHint: '24 scenes', scenesHintUz: '24 ta sahna' },
  { seconds: 600, labelUz: '10 daqiqa (Mini film)', labelEn: '10 min (Short Film)', scenesHint: '30 scenes', scenesHintUz: '30 ta sahna' },
];

export const VISUAL_STYLE_PRESETS: { id: string; labelUz: string; labelEn: string; defaultTime: TimeOfDay; defaultWeather: WeatherType }[] = [
  { id: 'cinematic_uzbek', labelUz: 'Yorqin Oʻzbek Roblox Kino', labelEn: 'Bright Uzbek Roblox Cinema', defaultTime: 'day', defaultWeather: 'none' },
  { id: 'night_mystery', labelUz: 'Tungi Sir va Detektiv', labelEn: 'Night Mystery & Suspense', defaultTime: 'night', defaultWeather: 'none' },
  { id: 'golden_sunset', labelUz: 'Oltin Quyosh Botishi', labelEn: 'Golden Hour Drama', defaultTime: 'sunset', defaultWeather: 'embers' },
  { id: 'snow_portal', labelUz: 'Qorli Sehr va Portal', labelEn: 'Snowy Magic & Portals', defaultTime: 'day', defaultWeather: 'snow' },
];

export interface AbilityMeta {
  id: AbilityId;
  name: string;
  uzName: string;
  unlockLevel: number;
  color: string;
  description: string;
  descriptionUz: string;
}

export const ABILITIES: AbilityMeta[] = [
  {
    id: 'dark_shield',
    name: 'Dark Shield',
    uzName: 'Qorongʻu qalqon',
    unlockLevel: 2,
    color: '#6366f1',
    description: 'Protective orbital ring around the hero.',
    descriptionUz: 'Qahramon atrofida himoya halqasini hosil qiladi.',
  },
  {
    id: 'lightning_step',
    name: 'Lightning Step',
    uzName: 'Chaqmoq qadami',
    unlockLevel: 5,
    color: '#38bdf8',
    description: 'Crackling ground sparks and speed arcs.',
    descriptionUz: 'Tezkor yugurishda chaqmoq uchqunlarini chiqaradi.',
  },
  {
    id: 'shadow_blade',
    name: 'Shadow Blade',
    uzName: 'Soya qilichi',
    unlockLevel: 8,
    color: '#a855f7',
    description: 'Ignites the hero energy blade with violet fire.',
    descriptionUz: 'Qahramon qilichini binafsha olov bilan yoqadi.',
  },
  {
    id: 'time_freeze',
    name: 'Time Freeze',
    uzName: 'Vaqtni toʻxtatish',
    unlockLevel: 12,
    color: '#22d3ee',
    description: 'Suspends crystalline time shards mid-air.',
    descriptionUz: 'Havoda muzlagan vaqt parchalarini toʻxtatib qoʻyadi.',
  },
  {
    id: 'nova_awakening',
    name: 'Nova Awakening',
    uzName: 'Nova uygʻonishi',
    unlockLevel: 18,
    color: '#f59e0b',
    description: 'Full ascension pillar with glowing eyes and golden-violet halo.',
    descriptionUz: 'Yorqin koʻzlar va oltin-binafsha nur ustuni bilan kuch uygʻotadi.',
  },
];

export const BODY_TYPE_OPTIONS: { id: BodyType; label: string; labelUz: string; hint: string; hintUz: string }[] = [
  { id: 'slim_teen', label: 'Slim Teen', labelUz: 'Ingichka oʻsmir', hint: 'Agile youth build', hintUz: 'Chaqqon yosh qomat' },
  { id: 'hero_athletic', label: 'Athletic Hero', labelUz: 'Sportchi qahramon', hint: 'Balanced strong shoulders', hintUz: 'Keng yelkali baquvvat qomat' },
  { id: 'tall_exec', label: 'Tall Executive', labelUz: 'Baland boʻyli', hint: 'Taller slender stature', hintUz: 'Baland va rasmiy qomat' },
  { id: 'compact_elder', label: 'Compact Elder', labelUz: 'Keksa / Ixcham', hint: 'Warm shorter stature', hintUz: 'Pastroq iliq qomat' },
  { id: 'sturdy_heavy', label: 'Sturdy Broad', labelUz: 'Yirik va baquvvat', hint: 'Wide & heavy build', hintUz: 'Keng va salobatli tana' },
];

export const OUTFIT_STYLE_OPTIONS: { id: OutfitStyle; label: string; labelUz: string }[] = [
  { id: 'street_hoodie', label: 'Street Hoodie', labelUz: 'Koʻcha hudisi (kapishonli)' },
  { id: 'blogger_blazer', label: 'Blogger Blazer & Tie', labelUz: 'Kostyum va galstuk' },
  { id: 'cozy_cardigan', label: 'Cozy Cardigan / Apron', labelUz: 'Fartuk yoki issiq jemfer' },
  { id: 'city_coat', label: 'Long City Coat / Chapan', labelUz: 'Uzun palto yoki chopon' },
  { id: 'hero_jacket', label: 'Hero Armored Jacket', labelUz: 'Qahramon kurtkasi' },
  { id: 'tracksuit', label: 'Sport Tracksuit', labelUz: 'Sport kiyimi' },
];

export const OUTFIT_PATTERN_OPTIONS: { id: OutfitPattern; label: string; labelUz: string }[] = [
  { id: 'solid', label: 'Solid Clean', labelUz: 'Tekis silliq rang' },
  { id: 'chapan', label: 'Uzbek Chapan Stripes', labelUz: 'Oʻzbekcha chopon yoʻli' },
  { id: 'striped', label: 'Horizontal Stripes', labelUz: 'Chiziqli koʻylak' },
  { id: 'gingham', label: 'Chef Gingham Check', labelUz: 'Katakli oshpaz koʻylagi' },
  { id: 'suit', label: 'Classic Suit & Tie', labelUz: 'Rasmiy kostyum-shim' },
  { id: 'school_crest', label: 'Academy Crest', labelUz: 'Akademiya formasi' },
];

export const HEADGEAR_OPTIONS: { id: HeadgearType; label: string; labelUz: string }[] = [
  { id: 'none', label: 'Hair Only', labelUz: 'Faqat soch' },
  { id: 'uzbek_doppi', label: 'Uzbek Doppi', labelUz: 'Oʻzbek doʻppisi' },
  { id: 'chef_toque', label: 'Tall Chef Hat', labelUz: 'Oshpaz qalpogʻi' },
  { id: 'police_cap', label: 'Police / Officer Cap', labelUz: 'Politsiya furajkasi' },
  { id: 'headscarf', label: 'Traditional Headscarf', labelUz: 'Roʻmol' },
  { id: 'cap_backwards', label: 'Street Cap', labelUz: 'Teskari kepka' },
  { id: 'crown', label: 'Creator Crown', labelUz: 'Oltin toj' },
  { id: 'blindfold', label: 'Hero Blindfold', labelUz: 'Koʻz bogʻichi' },
  { id: 'headphones', label: 'Studio Headphones', labelUz: 'Quloqchin' },
];

export const CHEST_BADGE_OPTIONS: { id: ChestBadgeType; label: string; labelUz: string }[] = [
  { id: 'none', label: 'None', labelUz: 'Yoʻq' },
  { id: 'timer_12', label: 'Chest Clock [12]', labelUz: 'Koʻkrak soati [12]' },
  { id: 'speed_10', label: 'Speed Meter [10]', labelUz: 'Tezlik belgisi [10]' },
  { id: 'vip_50k', label: '50K Creator Badge', labelUz: '50K obunachi belgisi' },
  { id: 'dollar_tag', label: '$12,000 Price Tag', labelUz: '$12,000 narx belgisi' },
];

export const HAIR_STYLE_OPTIONS: { id: HairStyle; label: string; labelUz: string }[] = [
  { id: 'short_fade', label: 'Modern Short Fade', labelUz: 'Zamonaviy kalta soch' },
  { id: 'blogger_wave', label: 'Blogger Side Wave', labelUz: 'Toʻlqinli uzun soch' },
  { id: 'elder_bun', label: 'Classic Elder Bun', labelUz: 'Yigʻilgan oq soch' },
  { id: 'cap_backwards', label: 'Street Cap', labelUz: 'Kepkali soch' },
  { id: 'spiky', label: 'Spiky Hero', labelUz: 'Tik qahramon sochi' },
  { id: 'swept', label: 'Side Swept', labelUz: 'Yon tomonga taralgan' },
  { id: 'hood', label: 'Stealth Hood', labelUz: 'Yashirin kapishon' },
  { id: 'crown', label: 'Creator Crown', labelUz: 'Tojli soch' },
];

export const ACCESSORY_OPTIONS: { id: AccessoryType; label: string; labelUz: string }[] = [
  { id: 'none', label: 'None', labelUz: 'Yoʻq' },
  { id: 'selfie_phone', label: 'Smartphone / Camera', labelUz: 'Telefon / Kamera' },
  { id: 'glasses', label: 'Smart Glasses', labelUz: 'Oddiy koʻzoynak' },
  { id: 'sunglasses', label: 'VIP Sunglasses', labelUz: 'Qora koʻzoynak' },
  { id: 'headscarf', label: 'Traditional Scarf', labelUz: 'Boʻyin sharfi' },
  { id: 'headphones', label: 'Creator Headphones', labelUz: 'Katta quloqchin' },
  { id: 'microphone', label: 'Reporter Mic', labelUz: 'Muxbir mikrofoni' },
];

export const WALK_STYLE_OPTIONS: { id: WalkStyle; label: string; labelUz: string }[] = [
  { id: 'bounce', label: 'Energetic Youth Bounce', labelUz: 'Chaqqon yoshona yurish' },
  { id: 'confident', label: 'Confident Stride', labelUz: 'Dadil va ishonchli qadam' },
  { id: 'calm_elder', label: 'Calm Gentle Pace', labelUz: 'Vazmin keksa qadami' },
  { id: 'hurry', label: 'Busy Hustle', labelUz: 'Shoshilinch yurish' },
  { id: 'heroic', label: 'Bold Hero March', labelUz: 'Qahramonona yurish' },
];

export const FACE_PRESET_OPTIONS: { id: FacePreset; label: string; labelUz: string }[] = [
  { id: 'youth_bright', label: 'Youth Bright', labelUz: 'Yosh va ochiq chehra' },
  { id: 'dad_mustache', label: 'Dad Mustache', labelUz: 'Moʻylovli jiddiy yuz' },
  { id: 'mom_glam', label: 'Blogger Glam', labelUz: 'Chiroyli ayol chehrasi' },
  { id: 'grandma_warm', label: 'Warm Elder', labelUz: 'Mehribon keksa yuz' },
  { id: 'cool_gamer', label: 'Cool Street', labelUz: 'Zamonaviy oʻsmir yuzi' },
  { id: 'creepy_chef', label: 'Mysterious Chef Grin', labelUz: 'Sirli va qoʻrqinchli tabassum' },
  { id: 'strict_officer', label: 'Strict Officer', labelUz: 'Qattiqqoʻl nazoratchi yuzi' },
];

export const LOCATION_MODE_OPTIONS: { id: LocationMode; label: string; labelUz: string }[] = [
  { id: 'exterior', label: 'City Boulevard', labelUz: 'Shahar koʻchasi' },
  { id: 'plaza', label: 'Grand Plaza / Portals', labelUz: 'Katta maydon va sirli eshiklar' },
  { id: 'mahalla_table', label: 'Mahalla Tea Table', labelUz: 'Mahalla xontaxtasi (davra suhbati)' },
  { id: 'interior', label: 'Interior Room', labelUz: 'Xona ichi (uy yoki doʻkon)' },
  { id: 'rooftop', label: 'Rooftop', labelUz: 'Bino tomi usti' },
];

export const SECONDARY_CAST_OPTIONS: { id: SecondaryCastId; label: string; labelUz: string; roleNote: string; roleNoteUz: string }[] = [
  { id: 'none', label: 'Solo Scene (No Co-Star)', labelUz: 'Faqat asosiy qahramon', roleNote: 'Focus purely on protagonist', roleNoteUz: 'Sahnada faqat bitta qahramon' },
  { id: 'mahalla_elder', label: 'Boshliq Bobo (Doʻppi & Chapon)', labelUz: 'Boshliq Bobo (Doʻppi va Chopon)', roleNote: 'Wise elder with white beard & chapan', roleNoteUz: 'Oq soqolli dono oqsoqol' },
  { id: 'butcher_chef', label: 'Qassob Usta (Sirli Oshpaz)', labelUz: 'Qassob Usta (Sirli oshpaz)', roleNote: 'Chef toque, red gingham shirt & wide grin', roleNoteUz: 'Baland qalpoqli va fartukli sirli oshpaz' },
  { id: 'clout_officer', label: 'Politsiya / Nazoratchi', labelUz: 'Politsiya / Nazoratchi', roleNote: 'Officer cap, sunglasses & strict patrol', roleNoteUz: 'Furajkali va koʻzoynakli nazoratchi' },
  { id: 'grandma_50k', label: 'Buvi · 50K Yulduz', labelUz: 'Buvi · 50K yulduz', roleNote: 'Cozy elder vlogger with phone & scarf', roleNoteUz: 'Roʻmolli va telefonli zamonaviy buvi' },
  { id: 'mom_blogger', label: 'Oyi · Top Blogger', labelUz: 'Oyi · Mashhur blogger', roleNote: 'Glam blazer, wavy hair & selfie camera', roleNoteUz: 'Selfi kamerali faol oyi' },
  { id: 'dad_blogger', label: 'Dada · Tech Review', labelUz: 'Dada · Texno sharhlovchi', roleNote: 'Tall dad with glasses, mustache & mic', roleNoteUz: 'Koʻzoynakli va mikrofonli dada' },
  { id: 'rival_creator', label: '500K Mashhur Blogger', labelUz: '500K mashhur raqib', roleNote: 'Flashy creator with headphones & crown', roleNoteUz: 'Toj va quloqchinli mashhur raqib' },
];

export const SECONDARY_ANIM_OPTIONS: { id: SecondaryAnimation; label: string; labelUz: string }[] = [
  { id: 'talk', label: 'Talking to Hero', labelUz: 'Qahramon bilan gaplashmoqda' },
  { id: 'sit', label: 'Seated at Table', labelUz: 'Xontaxta atrofida oʻtiribdi' },
  { id: 'record_video', label: 'Recording Video / Selfie', labelUz: 'Video olmoqda' },
  { id: 'deny_stop', label: 'Blocking / Hand Stop', labelUz: 'Yoʻlni toʻsib toʻxtatmoqda' },
  { id: 'walk', label: 'Walking Nearby', labelUz: 'Yonidan yurib oʻtmoqda' },
  { id: 'react_shock', label: 'Shocked Reaction', labelUz: 'Hayratdan qotib qoldi' },
  { id: 'idle', label: 'Standing & Watching', labelUz: 'Qarab turibdi' },
];

export const CAMERA_PRESETS: { id: CameraPreset; label: string; labelUz: string; hint: string; hintUz: string }[] = [
  { id: 'wide_establishing', label: 'Wide Establishing', labelUz: 'Umumiy shahar koʻrinishi', hint: 'City skyline sweep', hintUz: 'Shahar va koʻchani keng koʻrsatadi' },
  { id: 'medium_shot', label: 'Medium Shot', labelUz: 'Oʻrta plan (belgacha)', hint: 'Balanced torso & city frame', hintUz: 'Qahramon va atrofdagi muhit teng koʻrinadi' },
  { id: 'closeup_hero', label: 'Hero Close-Up', labelUz: 'Yirik plan (yuzga yaqin)', hint: 'Face & expression focus', hintUz: 'Yuz ifodasi va mimikani yaqindan koʻrsatadi' },
  { id: 'over_the_shoulder', label: 'Over-the-Shoulder', labelUz: 'Yelka ortidan koʻrinish', hint: 'Dialogue & dramatic reveal', hintUz: 'Suhbat va qarama-qarshi tomonni koʻrsatadi' },
  { id: 'low_hero', label: 'Low Hero Angle', labelUz: 'Pastdan yuqoriga rakurs', hint: 'Dynamic upward frame', hintUz: 'Qahramonni kuchli va salobatli koʻrsatadi' },
  { id: 'orbit_dramatic', label: 'Dramatic Orbit', labelUz: 'Aylanma kinokamera', hint: 'Circular reveal shot', hintUz: 'Qahramon atrofida silliq aylanadi' },
  { id: 'chase_run', label: 'Dynamic Follow', labelUz: 'Ortidan quvib borish', hint: 'Tracking action motion', hintUz: 'Yugurish va harakatni kuzatib boradi' },
  { id: 'top_reveal', label: 'High Aerial', labelUz: 'Yuqoridan umumiy koʻrinish', hint: 'Top-down city reveal', hintUz: 'Maydon va binolarni tepadan koʻrsatadi' },
  { id: 'dynamic_zoom', label: 'Dynamic Zoom', labelUz: 'Keskin yaqinlashish', hint: 'Dramatic dolly rush', hintUz: 'Muhim lahzada tez yaqinlashadi' },
  { id: 'battle_split', label: 'Two-Shot / Confrontation', labelUz: 'Ikkala tomon toʻqnashuvi', hint: 'Hero & co-star / enemy', hintUz: 'Qahramon va raqibni bir kadrda koʻrsatadi' },
];

export const ANIMATION_OPTIONS: { id: CharacterAnimation; label: string; labelUz: string }[] = [
  { id: 'idle', label: 'Idle Breath', labelUz: 'Tinch turish' },
  { id: 'walk', label: 'Walk', labelUz: 'Yurish' },
  { id: 'run', label: 'Sprint Run', labelUz: 'Tez yugurish' },
  { id: 'talk', label: 'Talking Gestures', labelUz: 'Gapirish va qoʻl harakati' },
  { id: 'sit', label: 'Sit at Table', labelUz: 'Stol atrofida oʻtirish' },
  { id: 'look_around', label: 'Look Around', labelUz: 'Atrofga qarash' },
  { id: 'react_shock', label: 'React Shocked', labelUz: 'Hayratlanish / Qoʻrqish' },
  { id: 'jump', label: 'Jump', labelUz: 'Sakrash' },
  { id: 'turn', label: 'Turn Pivot', labelUz: 'Ortga burilish' },
  { id: 'dodge', label: 'Quick Dodge', labelUz: 'Chap berib qochish' },
  { id: 'fall', label: 'Fall Down', labelUz: 'Yiqilish' },
  { id: 'fight', label: 'Fight Combo', labelUz: 'Jang harakati' },
  { id: 'use_ability', label: 'Use Ability', labelUz: 'Maxsus kuch ishlatish' },
  { id: 'awaken', label: 'Power Awaken', labelUz: 'Kuch uygʻonishi' },
];

export const EXPRESSION_OPTIONS: { id: FacialExpression; label: string; labelUz: string }[] = [
  { id: 'calm', label: 'Calm', labelUz: 'Xotirjam' },
  { id: 'smile', label: 'Smile', labelUz: 'Tabassum' },
  { id: 'determined', label: 'Determined', labelUz: 'Qatʼiyatli' },
  { id: 'shocked', label: 'Shocked', labelUz: 'Hayratda / Shokda' },
  { id: 'angry', label: 'Angry', labelUz: 'Jahli chiqqan' },
  { id: 'awakened', label: 'Awakened', labelUz: 'Nurli uygʻonish' },
];

export const TIME_OF_DAY_OPTIONS: { id: TimeOfDay; label: string; labelUz: string }[] = [
  { id: 'day', label: 'Sunny Day', labelUz: 'Yorugʻ quyoshli kun' },
  { id: 'sunset', label: 'Golden Sunset', labelUz: 'Oltin quyosh botishi' },
  { id: 'night', label: 'Evening Neon', labelUz: 'Oydin oqshom' },
  { id: 'midnight', label: 'Deep Night', labelUz: 'Qorongʻu yarim tun' },
  { id: 'storm', label: 'Dramatic Storm', labelUz: 'Boʻronli osmon' },
];

export const VFX_OPTIONS: { id: import('../types/studio').VfxType; label: string; labelUz: string }[] = [
  { id: 'none', label: 'None', labelUz: 'Effektsiz' },
  { id: 'magic_particles', label: 'Sparkles / Glow', labelUz: 'Yorqin uchqunlar' },
  { id: 'energy_aura', label: 'Energy Aura', labelUz: 'Energiya halqasi' },
  { id: 'smoke', label: 'Rising Smoke', labelUz: 'Tuman va tutun' },
  { id: 'explosion', label: 'Shock Burst', labelUz: 'Kuchli portlash toʻlqini' },
  { id: 'lightning', label: 'Lightning Bolt', labelUz: 'Chaqmoq urishi' },
  { id: 'energy_wave', label: 'Energy Wave', labelUz: 'Nurli toʻlqin' },
  { id: 'portal', label: 'Portal Vortex', labelUz: 'Sehrli portal girdobi' },
  { id: 'ability_burst', label: 'Ability Burst', labelUz: 'Kuch chaqnashi' },
];

export const GRAPHICS_OPTIONS: { id: import('../types/studio').GraphicsQuality; label: string; labelUz: string; hint: string; hintUz: string }[] = [
  { id: 'low', label: 'Low', labelUz: 'Tezkor (Oddiy)', hint: 'Best for older Android', hintUz: 'Telefonlarda tez ishlaydi' },
  { id: 'medium', label: 'Medium', labelUz: 'Oʻrtacha (Muvozanatli)', hint: 'Balanced quality', hintUz: 'Sifat va tezlik muvozanati' },
  { id: 'high', label: 'High', labelUz: 'Yuqori (Kino sifati)', hint: 'Full cinematic effects', hintUz: 'Toʻliq soyalar va yuqori sifat' },
];

export const WEATHER_OPTIONS: { id: WeatherType; label: string; labelUz: string }[] = [
  { id: 'none', label: 'Clear', labelUz: 'Ochiq havo' },
  { id: 'rain', label: 'Rain', labelUz: 'Yomgʻir' },
  { id: 'snow', label: 'Snow', labelUz: 'Qor' },
  { id: 'embers', label: 'Warm Sparks', labelUz: 'Oltin uchqunlar' },
  { id: 'ash', label: 'Ash / Dust', labelUz: 'Chang va kul' },
];

export const ENEMY_OPTIONS: { id: EnemyType; label: string; labelUz: string }[] = [
  { id: 'none', label: 'No Monster', labelUz: 'Raqibsiz' },
  { id: 'shadow_golem', label: 'Skeleton / Shadow Commander', labelUz: 'Skelet qoʻmondon (Katta raqib)' },
  { id: 'frost_sentinel', label: 'Frost Sentinel', labelUz: 'Muz qoʻriqchisi' },
  { id: 'sand_warden', label: 'Sand Warden', labelUz: 'Qum qoʻriqchisi' },
];

export const SUBTITLE_THEME_OPTIONS: { id: SubtitleTheme; label: string; labelUz: string; hint: string; hintUz: string }[] = [
  { id: 'frosted_gold', label: 'Frosted Glass (Reels)', labelUz: 'Shaffof oyna kapsula', hint: 'Translucent capsule + bold text', hintUz: 'Qisqa videolar uchun zamonaviy shaffof fon' },
  { id: 'yellow_outline', label: 'Gold Viral Outline', labelUz: 'Sariq qalin hoshiyali', hint: 'Warm yellow with thick black stroke', hintUz: 'Sariq matn va qora kontur — juda aniq koʻrinadi' },
  { id: 'white_outline', label: 'Crisp White Outline', labelUz: 'Oq qalin hoshiyali', hint: 'High-contrast bold white', hintUz: 'Toza oq harflar va qora hoshiya' },
  { id: 'cinematic_bold', label: 'Cinematic Bold', labelUz: 'Kino uslubi', hint: 'Strong white & dark box accent', hintUz: 'Qalin oq matn va qorongʻu soya' },
  { id: 'neon_edge', label: 'Neon Glow', labelUz: 'Yorqin neon nurli', hint: 'Glowing electric rim', hintUz: 'Moviy nur sochib turuvchi yozuv' },
  { id: 'golden_story', label: 'Golden Story', labelUz: 'Oltin hikoya uslubi', hint: 'Warm amber highlight', hintUz: 'Iliq oltin rangli subtitr' },
  { id: 'soft_card', label: 'Soft Card', labelUz: 'Qora tasmali fon', hint: 'Dark studio subtitle bar', hintUz: 'Matn tagida yumshoq qora tasma' },
];

export const SFX_OPTIONS: { id: SfxType; label: string; labelUz: string }[] = [
  { id: 'level_up', label: 'Viral Notification / Level Up', labelUz: 'Daraja oshishi / Bildirishnoma' },
  { id: 'portal_whoosh', label: 'Scene Whoosh', labelUz: 'Sahna almashish shovqini' },
  { id: 'heartbeat', label: 'Suspense Heartbeat', labelUz: 'Yurak urishi (hayajon)' },
  { id: 'impact_boom', label: 'Dramatic Boom', labelUz: 'Kuchli zarba ovozi' },
  { id: 'footsteps', label: 'Fast Footsteps', labelUz: 'Tezkor qadam tovushi' },
  { id: 'thunder', label: 'Thunder Crack', labelUz: 'Momaqaldiroq' },
  { id: 'sword_slash', label: 'Action Swipe', labelUz: 'Qilich / Harakat ovozi' },
];

export const MUSIC_MOODS: { id: MusicMood; label: string; labelUz: string; desc: string; descUz: string }[] = [
  { id: 'none', label: 'None', labelUz: 'Musiqasiz', desc: 'Narration only', descUz: 'Faqat ovozli hikoya' },
  { id: 'epic_rise', label: 'Upbeat Story', labelUz: 'Koʻtarinki va yorqin', desc: 'Bright cinematic ascending chords', descUz: 'Zamonaviy jonli ohang' },
  { id: 'mystery_pulse', label: 'Mystery Pulse', labelUz: 'Sirli va hayajonli', desc: 'Low suspenseful bass & plucks', descUz: 'Detektiv va sirli hikoyalar uchun' },
  { id: 'frost_ambient', label: 'Calm Ambient', labelUz: 'Sokin va iliq', desc: 'Airy pads & chimes', descUz: 'Tinch suhbat va mahalla sahnalari uchun' },
  { id: 'battle_drums', label: 'High Tension', labelUz: 'Keskin va shiddatli', desc: 'Rhythmic dramatic beat', descUz: 'Taʼqib va jang sahnalari uchun' },
];

export const DEFAULT_CHARACTER: CharacterConfig = {
  id: 'hero-kamron',
  role: 'hero',
  name: 'Kamron',
  skinColor: '#f3c59e',
  jacketColor: '#e11d48',
  shirtColor: '#f8fafc',
  pantsColor: '#1e293b',
  shoeColor: '#f59e0b',
  hairColor: '#1c1917',
  accentColor: '#38bdf8',
  hairStyle: 'short_fade',
  bodyType: 'slim_teen',
  outfitStyle: 'street_hoodie',
  outfitPattern: 'solid',
  headgear: 'none',
  chestBadge: 'none',
  accessory: 'none',
  walkStyle: 'bounce',
  facePreset: 'youth_bright',
  hasCape: false,
  hasWeapon: false,
  expression: 'determined',
  level: 1,
  xp: 25,
  maxXp: 100,
  unlockedAbilities: ['dark_shield'],
  activeAbility: null,
  hiddenMissionTitle: 'Haqiqiy sirni fosh qilish',
  hiddenMissionProgress: 1,
  hiddenMissionTarget: 5,
};

export const SECONDARY_CAST_CONFIGS: Record<
  Exclude<SecondaryCastId, 'none'>,
  { label: string; config: CharacterConfig }
> = {
  mahalla_elder: {
    label: 'Boshliq Bobo (Do‘ppi & Chapon)',
    config: {
      ...DEFAULT_CHARACTER,
      id: 'cast-bobo',
      role: 'elder',
      name: 'Bobo',
      skinColor: '#ecc098',
      jacketColor: '#1d4ed8',
      shirtColor: '#38bdf8',
      pantsColor: '#1e293b',
      shoeColor: '#1f2937',
      hairColor: '#e5e7eb',
      accentColor: '#38bdf8',
      hairStyle: 'short_fade',
      bodyType: 'compact_elder',
      outfitStyle: 'city_coat',
      outfitPattern: 'chapan',
      headgear: 'uzbek_doppi',
      chestBadge: 'none',
      accessory: 'none',
      walkStyle: 'calm_elder',
      facePreset: 'grandma_warm',
      expression: 'smile',
      level: 1,
    },
  },
  butcher_chef: {
    label: 'Qassob Usta (Sirli Oshpaz)',
    config: {
      ...DEFAULT_CHARACTER,
      id: 'cast-qassob',
      role: 'antagonist',
      name: 'Qassob Usta',
      skinColor: '#f5cfa5',
      jacketColor: '#7f1d1d',
      shirtColor: '#dc2626',
      pantsColor: '#18181b',
      shoeColor: '#09090b',
      hairColor: '#451a03',
      accentColor: '#ef4444',
      hairStyle: 'short_fade',
      bodyType: 'sturdy_heavy',
      outfitStyle: 'cozy_cardigan',
      outfitPattern: 'gingham',
      headgear: 'chef_toque',
      chestBadge: 'none',
      accessory: 'none',
      walkStyle: 'heroic',
      facePreset: 'creepy_chef',
      expression: 'angry',
      level: 5,
    },
  },
  grandma_50k: {
    label: 'Buvi (50K Obunachi)',
    config: {
      ...DEFAULT_CHARACTER,
      id: 'cast-buvi',
      role: 'elder',
      name: 'Buvi',
      skinColor: '#f4ccb0',
      jacketColor: '#db2777',
      shirtColor: '#fef3c7',
      pantsColor: '#4c1d95',
      shoeColor: '#be185d',
      hairColor: '#d1d5db',
      accentColor: '#f472b6',
      hairStyle: 'elder_bun',
      bodyType: 'compact_elder',
      outfitStyle: 'cozy_cardigan',
      outfitPattern: 'solid',
      headgear: 'headscarf',
      chestBadge: 'vip_50k',
      accessory: 'headscarf',
      walkStyle: 'calm_elder',
      facePreset: 'grandma_warm',
      expression: 'smile',
      level: 1,
    },
  },
  mom_blogger: {
    label: 'Oyi (50K Blogger)',
    config: {
      ...DEFAULT_CHARACTER,
      id: 'cast-oyi',
      role: 'ally',
      name: 'Oyi',
      skinColor: '#f6cbb0',
      jacketColor: '#f43f5e',
      shirtColor: '#fff1f2',
      pantsColor: '#1f2937',
      shoeColor: '#fb7185',
      hairColor: '#7c2d12',
      accentColor: '#fb7185',
      hairStyle: 'blogger_wave',
      bodyType: 'hero_athletic',
      outfitStyle: 'blogger_blazer',
      outfitPattern: 'solid',
      headgear: 'none',
      chestBadge: 'vip_50k',
      accessory: 'selfie_phone',
      walkStyle: 'confident',
      facePreset: 'mom_glam',
      expression: 'smile',
      level: 1,
    },
  },
  dad_blogger: {
    label: 'Dada (50K Tech)',
    config: {
      ...DEFAULT_CHARACTER,
      id: 'cast-dada',
      role: 'ally',
      name: 'Dada',
      skinColor: '#ecc096',
      jacketColor: '#0f766e',
      shirtColor: '#f1f5f9',
      pantsColor: '#0f172a',
      shoeColor: '#14b8a6',
      hairColor: '#27272a',
      accentColor: '#2dd4bf',
      hairStyle: 'swept',
      bodyType: 'tall_exec',
      outfitStyle: 'blogger_blazer',
      outfitPattern: 'suit',
      headgear: 'none',
      chestBadge: 'none',
      accessory: 'glasses',
      walkStyle: 'confident',
      facePreset: 'dad_mustache',
      expression: 'determined',
      level: 1,
    },
  },
  clout_officer: {
    label: 'Politsiya / Nazoratchi',
    config: {
      ...DEFAULT_CHARACTER,
      id: 'cast-officer',
      role: 'authority',
      name: 'Ofitser Alisher',
      skinColor: '#f1c29b',
      jacketColor: '#60a5fa',
      shirtColor: '#93c5fd',
      pantsColor: '#1e293b',
      shoeColor: '#0f172a',
      hairColor: '#ea580c',
      accentColor: '#3b82f6',
      hairStyle: 'blogger_wave',
      bodyType: 'hero_athletic',
      outfitStyle: 'blogger_blazer',
      outfitPattern: 'suit',
      headgear: 'police_cap',
      chestBadge: 'none',
      accessory: 'none',
      walkStyle: 'heroic',
      facePreset: 'strict_officer',
      expression: 'determined',
      level: 3,
    },
  },
  rival_creator: {
    label: 'Top Creator',
    config: {
      ...DEFAULT_CHARACTER,
      id: 'cast-aziz',
      role: 'antagonist',
      name: 'Aziz VIP',
      skinColor: '#f3c59e',
      jacketColor: '#7c3aed',
      shirtColor: '#fef08a',
      pantsColor: '#1e1b4b',
      shoeColor: '#22d3ee',
      hairColor: '#facc15',
      accentColor: '#22d3ee',
      hairStyle: 'spiky',
      bodyType: 'hero_athletic',
      outfitStyle: 'tracksuit',
      outfitPattern: 'striped',
      headgear: 'crown',
      chestBadge: 'vip_50k',
      accessory: 'headphones',
      walkStyle: 'hurry',
      facePreset: 'cool_gamer',
      expression: 'smile',
      level: 2,
    },
  },
};

export function buildDefaultCastRoster(): CharacterConfig[] {
  return [
    { ...DEFAULT_CHARACTER },
    { ...SECONDARY_CAST_CONFIGS.mahalla_elder.config },
    { ...SECONDARY_CAST_CONFIGS.mom_blogger.config },
    { ...SECONDARY_CAST_CONFIGS.clout_officer.config },
    { ...SECONDARY_CAST_CONFIGS.butcher_chef.config },
  ];
}

export function createSubtitleLinesFromScenes(scenes: SceneItem[]): SubtitleItem[] {
  const subs: SubtitleItem[] = [];
  let cursor = 0;

  for (const scene of scenes) {
    const rawSentences = scene.narrationText
      .split(/(?<=[.!?…])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const chunks = rawSentences.length > 0 ? rawSentences : [scene.title];
    const totalChars = chunks.reduce((sum, c) => sum + Math.max(c.length, 6), 0);
    let localCursor = cursor;

    for (let i = 0; i < chunks.length; i++) {
      const weight = Math.max(chunks[i].length, 6) / totalChars;
      const partDur = scene.duration * weight;
      const end = i === chunks.length - 1 ? cursor + scene.duration : localCursor + partDur;
      subs.push({
        id: `sub-${scene.id}-${i}`,
        text: chunks[i],
        startTime: Number(localCursor.toFixed(2)),
        endTime: Number(end.toFixed(2)),
      });
      localCursor = end;
    }

    cursor += scene.duration;
  }

  return subs;
}

export interface StoryTemplate {
  id: string;
  title: string;
  cityTheme: CityId;
  cityLaw: string;
  mysteryHook: string;
  twistNote: string;
  endingHook: string;
  heroOverride?: Partial<CharacterConfig>;
  scenes: SceneItem[];
}

export const STORY_TEMPLATES: StoryTemplate[] = [
  {
    id: 'sirli_ep1',
    title: 'Sirli Shahar: 12 Yosh Portali va Mahalla',
    cityTheme: 'sirli',
    cityLaw:
      "Bu shaharda 12 yoshga to‘lganingda ikkita eshikdan birini tanlashing shart: Qizil Sharlar Eshigi yoki Muzli Sirli Portal.",
    mysteryHook:
      "Hamma qizil sharli eshikni tanlaydi, chunki u quvnoq ko‘rinadi. Lekin hech kim uning ortida nima borligini bilmaydi!",
    twistNote:
      "Kamron mahalla choyxonasidagi bobolar maslahati bilan Muzli Portal sirini ochadi.",
    endingHook:
      "Obuna bo‘ling va izoh qoldiring — siz qaysi eshikni tanlagan bo‘lardingiz?",
    heroOverride: {
      name: 'Kamron',
      jacketColor: '#e11d48',
      outfitStyle: 'street_hoodie',
      chestBadge: 'timer_12',
    },
    scenes: [
      {
        id: 'sr-1',
        title: '1. Ikki eshik maydoni',
        narrationText:
          'Bu shaharda 12 yoshga to‘lganingda qizil sharli yoki muzli eshikdan birini tanlashing kerak!',
        whyHappens: 'Shahar markazidagi qadimiy portal maydonida hamma tanlov qiladi.',
        heroReaction: 'Kamron ikkita ulkan portal qarshisida hayrat bilan turibdi.',
        duration: 4.5,
        cityId: 'sirli',
        locationMode: 'plaza',
        timeOfDay: 'day',
        weather: 'snow',
        cameraPreset: 'wide_establishing',
        animation: 'look_around',
        expression: 'shocked',
        secondaryCast: 'clout_officer',
        secondaryAnimation: 'idle',
        enemyType: 'shadow_golem',
        heroLevelOverride: 1,
        abilityEffect: null,
        vfxEffect: 'portal',
        transition: 'cut',
        showLevelBanner: false,
        levelBannerText: '',
      },
      {
        id: 'sr-2',
        title: '2. Mahalla choyxonasidagi maslahat',
        narrationText:
          'Bu shaharda barcha muhim sirlar mahalladagi xontaxta atrofida hal qilinadi.',
        whyHappens: 'Mahalla oqsoqollari va qo‘shnilar choy ustida yashirin qonunni tushuntiradi.',
        heroReaction: 'Kamron ko‘k chapon kiygan boboning gaplarini diqqat bilan tinglaydi.',
        duration: 5.0,
        cityId: 'sirli',
        locationMode: 'mahalla_table',
        timeOfDay: 'day',
        weather: 'none',
        cameraPreset: 'medium_shot',
        animation: 'sit',
        expression: 'determined',
        secondaryCast: 'mahalla_elder',
        secondaryAnimation: 'sit',
        groupActors: [
          { castId: 'cast-bobo', animation: 'sit', seatOrSlot: 1 },
          { castId: 'cast-oyi', animation: 'sit', seatOrSlot: 2 },
          { castId: 'cast-dada', animation: 'sit', seatOrSlot: 3 },
        ],
        enemyType: 'none',
        heroLevelOverride: 2,
        abilityEffect: null,
        vfxEffect: 'none',
        transition: 'fade_black',
        showLevelBanner: false,
        levelBannerText: '',
      },
      {
        id: 'sr-3',
        title: '3. Qassob Ustaning siri',
        narrationText:
          'Biroq ko‘cha burchagida sirli Qassob Usta paydo bo‘ldi — uning daftarida qizil X belgisi bor edi!',
        whyHappens: 'Qonunni buzgan uylarga har shanba belgi qo‘yiladi.',
        heroReaction: 'Kamron uning qo‘lidagi belgini ko‘rib qotib qoladi.',
        duration: 4.5,
        cityId: 'sirli',
        locationMode: 'exterior',
        timeOfDay: 'sunset',
        weather: 'snow',
        cameraPreset: 'closeup_hero',
        animation: 'react_shock',
        expression: 'shocked',
        secondaryCast: 'butcher_chef',
        secondaryAnimation: 'deny_stop',
        enemyType: 'none',
        heroLevelOverride: 4,
        abilityEffect: 'dark_shield',
        vfxEffect: 'smoke',
        transition: 'zoom_fade',
        showLevelBanner: true,
        levelBannerText: 'SIRLI BELGI TOPILDI',
      },
      {
        id: 'sr-4',
        title: '4. Muzli portalning uyg‘onishi',
        narrationText:
          'Kamron qizil eshikdan emas, muzli portaldan o‘tdi — va butun shahar qonunini o‘zgartirdi! Obuna bo‘ling!',
        whyHappens: 'Haqiqiy jasorat qiyin yo‘lni tanlashda edi.',
        heroReaction: 'Kamron yangi kuch bilan portaldagi sirni ochadi.',
        duration: 5.0,
        cityId: 'sirli',
        locationMode: 'plaza',
        timeOfDay: 'night',
        weather: 'snow',
        cameraPreset: 'orbit_dramatic',
        animation: 'awaken',
        expression: 'awakened',
        secondaryCast: 'none',
        enemyType: 'frost_sentinel',
        heroLevelOverride: 12,
        abilityEffect: 'nova_awakening',
        vfxEffect: 'ability_burst',
        transition: 'flash_blue',
        showLevelBanner: true,
        levelBannerText: 'DARAJA 12 · SIR OCHILDI',
      },
    ],
  },
  {
    id: 'vaqt_ep1',
    title: 'Vaqt Shahri: Ko‘krakdagi 12 Soat',
    cityTheme: 'vaqt',
    cityLaw:
      "Bu shaharda har bir yolg‘on gapirganingda ko‘kragingdagi raqamli soatdan vaqt kamayadi.",
    mysteryHook:
      "Kamronning buvisi soat 12 da to‘xtab qolgan sirli qoidani aytib beradi, lekin soat nolga tushsa nima bo‘ladi?",
    twistNote:
      "Soat minorasidagi raqamlar aslida rostgo‘ylikni o‘lchar ekan.",
    endingHook:
      "Agar sizda ham shunday soat bo‘lsa, nechida turgan bo‘lardi? Izohda yozing!",
    heroOverride: {
      name: 'Jasur Bobo',
      skinColor: '#f1c29b',
      jacketColor: '#38bdf8',
      shirtColor: '#f8fafc',
      pantsColor: '#38bdf8',
      bodyType: 'compact_elder',
      outfitStyle: 'tracksuit',
      headgear: 'uzbek_doppi',
      chestBadge: 'timer_12',
      facePreset: 'grandma_warm',
      hairColor: '#f1f5f9',
    },
    scenes: [
      {
        id: 'vq-1',
        title: '1. Ko‘krakdagi 12 raqami',
        narrationText:
          'Bu shaharda har bir yolg‘on gap ko‘kragingdagi soatdan bir daqiqani o‘chirib tashlaydi.',
        whyHappens: 'Shahar markazidagi Yashil Tezlik Maydonida hamma soati bilan yuradi.',
        heroReaction: 'Jasur Bobo ko‘kragidagi 12 raqamini ko‘rsatib kulimsiraydi.',
        duration: 4.5,
        cityId: 'vaqt',
        locationMode: 'exterior',
        timeOfDay: 'day',
        weather: 'none',
        cameraPreset: 'medium_shot',
        animation: 'talk',
        expression: 'smile',
        secondaryCast: 'clout_officer',
        secondaryAnimation: 'idle',
        enemyType: 'none',
        heroLevelOverride: 1,
        abilityEffect: null,
        vfxEffect: 'magic_particles',
        transition: 'cut',
        showLevelBanner: false,
        levelBannerText: '',
      },
      {
        id: 'vq-2',
        title: '2. Tezlik chegarasi: 10',
        narrationText:
          'Bu shaharchada hamma tezlikka qarab baholanadi — kimning belbog‘ida 10 dan kam bo‘lsa, shahardan haydaladi!',
        whyHappens: 'Soat va tezlik nazoratchisi ko‘chalarni tekshiradi.',
        heroReaction: 'Qahramon yugurish chizig‘ida tezlikni oshirishga harakat qiladi.',
        duration: 5.0,
        cityId: 'vaqt',
        locationMode: 'plaza',
        timeOfDay: 'sunset',
        weather: 'embers',
        cameraPreset: 'chase_run',
        animation: 'run',
        expression: 'determined',
        secondaryCast: 'rival_creator',
        secondaryAnimation: 'walk',
        hudPriceOrTag: 'SPEED 10',
        enemyType: 'none',
        heroLevelOverride: 5,
        abilityEffect: 'lightning_step',
        vfxEffect: 'energy_wave',
        transition: 'zoom_fade',
        showLevelBanner: true,
        levelBannerText: 'TEZLIK: 10 KM/S',
      },
      {
        id: 'vq-3',
        title: '3. Vaqtni to‘xtatish',
        narrationText:
          'Soat nolga tushayotgan soniyada haqiqat aytildi va vaqt yana hamma uchun ochildi!',
        whyHappens: 'Rostgo‘ylik shahar minorasini qayta ishga tushirdi.',
        heroReaction: 'Qahramon vaqtni to‘xtatuvchi kuchni ishga soladi.',
        duration: 5.0,
        cityId: 'vaqt',
        locationMode: 'rooftop',
        timeOfDay: 'night',
        weather: 'none',
        cameraPreset: 'orbit_dramatic',
        animation: 'awaken',
        expression: 'awakened',
        secondaryCast: 'none',
        enemyType: 'sand_warden',
        heroLevelOverride: 12,
        abilityEffect: 'time_freeze',
        vfxEffect: 'ability_burst',
        transition: 'flash_blue',
        showLevelBanner: true,
        levelBannerText: 'VAQT QAYTA ISHLADI',
      },
    ],
  },
  {
    id: 'mashhur_ep1',
    title: 'Mashhurlar Shahri: Mafiya va Politsiya',
    cityTheme: 'mashhur',
    cityLaw:
      "Bu shaharda hamma mashhurlar va mafiyadan qo‘rqadi — ko‘chaga faqat VIP ruxsatnoma bilan chiqish mumkin.",
    mysteryHook:
      "PIZZA va BOOKS ko‘chasida oddiy politsiyachi sirli qora korteji to‘xtatib qoladi!",
    twistNote:
      "Saroy darvozasi ortidagi haqiqiy rahbar oddiy fuqaro bo‘lib chiqadi.",
    endingHook:
      "Politsiyachi endi nima qiladi? Davomini ko‘rish uchun obuna bo‘ling!",
    heroOverride: {
      name: 'Ofitser Bek',
      jacketColor: '#60a5fa',
      shirtColor: '#e0f2fe',
      pantsColor: '#1e293b',
      hairColor: '#ea580c',
      hairStyle: 'blogger_wave',
      outfitStyle: 'blogger_blazer',
      outfitPattern: 'suit',
      headgear: 'police_cap',
      facePreset: 'strict_officer',
    },
    scenes: [
      {
        id: 'ms-1',
        title: '1. Ko‘cha nazorati',
        narrationText:
          'Bu shaharda hech kim qora mashinalarning yo‘lini to‘sishga jur’at qilmaydi.',
        whyHappens: 'PIZZA va BOOKS do‘konlari yonida qora kortej to‘xtaydi.',
        heroReaction: 'Ofitser Bek dadil qadam bilan oldinga chiqadi.',
        duration: 4.5,
        cityId: 'mashhur',
        locationMode: 'exterior',
        timeOfDay: 'day',
        weather: 'none',
        cameraPreset: 'medium_shot',
        animation: 'talk',
        expression: 'determined',
        secondaryCast: 'dad_blogger',
        secondaryAnimation: 'deny_stop',
        hudPriceOrTag: '$50 JARIMA',
        enemyType: 'none',
        heroLevelOverride: 2,
        abilityEffect: null,
        vfxEffect: 'none',
        transition: 'cut',
        showLevelBanner: false,
        levelBannerText: '',
      },
      {
        id: 'ms-2',
        title: '2. Qizil gilam sahnasi',
        narrationText:
          'Saroy darvozasi ochildi va yulduzlar maydonida hamma uning haqiqiy qahramon ekanini ko‘rdi!',
        whyHappens: 'Kameralar va chiroqlar oddiy politsiyachiga qaratiladi.',
        heroReaction: 'Ofitser Bek olomon orasida boshini baland tutadi.',
        duration: 5.0,
        cityId: 'mashhur',
        locationMode: 'plaza',
        timeOfDay: 'sunset',
        weather: 'embers',
        cameraPreset: 'low_hero',
        animation: 'idle',
        expression: 'smile',
        secondaryCast: 'mom_blogger',
        secondaryAnimation: 'record_video',
        enemyType: 'none',
        heroLevelOverride: 8,
        abilityEffect: 'dark_shield',
        vfxEffect: 'magic_particles',
        transition: 'flash_blue',
        showLevelBanner: true,
        levelBannerText: 'SHAHAR QAHRAMONI',
      },
    ],
  },
  {
    id: 'pul_ep1',
    title: 'Pul Shahri: $12,000 Sirli Narx',
    cityTheme: 'pul',
    cityLaw:
      "Bu shaharda har bir uy, eshik va hatto salomlashish ham pul bilan o‘lchanadi.",
    mysteryHook:
      "Tungi mahalladagi oddiy uyning tepasida to‘satdan $12,000 yozuvi yonib qoladi!",
    twistNote:
      "Aslida eng qimmat boylik bankdagi oltin emas, do‘stona yordam ekan.",
    endingHook:
      "Pul Shahri banki ertaga yopiladimi? Izohda fikringizni yozing!",
    scenes: [
      {
        id: 'pl-1',
        title: '1. Tungi kottejlar ko‘chasi',
        narrationText:
          'Bu shaharda hatto oddiy ko‘chadan o‘tish uchun ham ko‘kragingda $12,000 bo‘lishi kerak.',
        whyHappens: 'Yulduzli tunda issiq chiroqli uylar oldida narx yorliqlari ko‘rinadi.',
        heroReaction: 'Kamron ko‘cha o‘rtasida turib o‘z uyiga qaraydi.',
        duration: 4.5,
        cityId: 'pul',
        locationMode: 'exterior',
        timeOfDay: 'night',
        weather: 'none',
        cameraPreset: 'wide_establishing',
        animation: 'look_around',
        expression: 'shocked',
        secondaryCast: 'clout_officer',
        secondaryAnimation: 'deny_stop',
        hudPriceOrTag: '$12,000',
        enemyType: 'none',
        heroLevelOverride: 1,
        abilityEffect: null,
        vfxEffect: 'magic_particles',
        transition: 'cut',
        showLevelBanner: false,
        levelBannerText: '',
      },
      {
        id: 'pl-2',
        title: '2. Oltin bank qarshisida',
        narrationText:
          'Kamron shahardagi eng katta bank eshigini ochdi — lekin ichkarida pul emas, sirli xat bor edi!',
        whyHappens: 'Shahar hokimi hamma oltinni yashirib qo‘ygan.',
        heroReaction: 'Kamron hayratdan qadam tashlaydi.',
        duration: 5.0,
        cityId: 'pul',
        locationMode: 'interior',
        timeOfDay: 'night',
        weather: 'none',
        cameraPreset: 'dynamic_zoom',
        animation: 'talk',
        expression: 'determined',
        secondaryCast: 'dad_blogger',
        secondaryAnimation: 'react_shock',
        hudPriceOrTag: '$0 QOLDI',
        enemyType: 'none',
        heroLevelOverride: 6,
        abilityEffect: 'shadow_blade',
        vfxEffect: 'energy_aura',
        transition: 'zoom_fade',
        showLevelBanner: true,
        levelBannerText: 'BANK SIRI OCHILDI',
      },
    ],
  },
  {
    id: 'blogger_ep1',
    title: 'Bloggerlar Shahri: 0 Obunachi',
    cityTheme: 'blogger',
    cityLaw:
      "Bu shaharda odamning obro‘sini fe’l-atvori emas, kanalidagi aktivlik hal qiladi.",
    mysteryHook:
      "Hamma 50K obunachiga ega, hatto buvi ham! Lekin Kamronning kanali bo‘m-bo‘sh.",
    twistNote:
      "Kamron samimiy hayotni suratga oladi va bir kechada butun shaharni larzaga soladi.",
    endingHook:
      "Endi Bloggerlar Shahri qonuni o‘zgaradimi? Obuna bo‘ling!",
    scenes: [
      {
        id: 'bl-1',
        title: '1. Bloggerlar Shahri',
        narrationText:
          'Bu shaharda hamma blogger! Dadangning ham, oyining ham, hatto buvingning ham ellik ming obunachisi bor!',
        whyHappens: 'Shahar ko‘chalarida hamma telefon ko‘tarib jonli efir qilib yuradi.',
        heroReaction: 'Kamron ko‘chada buvisi selfi olib yurganini ko‘rib hayron qoladi.',
        duration: 4.5,
        cityId: 'blogger',
        locationMode: 'exterior',
        timeOfDay: 'day',
        weather: 'none',
        cameraPreset: 'wide_establishing',
        animation: 'walk',
        expression: 'shocked',
        secondaryCast: 'grandma_50k',
        secondaryAnimation: 'record_video',
        hudPriceOrTag: '50K OBUNACHI',
        enemyType: 'none',
        heroLevelOverride: 1,
        abilityEffect: null,
        vfxEffect: 'magic_particles',
        transition: 'cut',
        showLevelBanner: false,
        levelBannerText: '',
      },
      {
        id: 'bl-2',
        title: '2. Oiladagi 50K taqqoslash',
        narrationText:
          'Uyda ham, kafeda ham faqat obunachi haqida gapirishardi — faqat Kamronning kanali nol edi.',
        whyHappens: 'Oyi va dada jonli efirda, lekin hech kim Kamronni tinglamaydi.',
        heroReaction: 'Kamron xafa bo‘lib o‘z xonasiga kiradi.',
        duration: 4.5,
        cityId: 'blogger',
        locationMode: 'interior',
        timeOfDay: 'day',
        weather: 'none',
        cameraPreset: 'over_the_shoulder',
        animation: 'talk',
        expression: 'determined',
        secondaryCast: 'mom_blogger',
        secondaryAnimation: 'record_video',
        enemyType: 'none',
        heroLevelOverride: 1,
        abilityEffect: null,
        vfxEffect: 'none',
        transition: 'fade_black',
        showLevelBanner: false,
        levelBannerText: '',
      },
      {
        id: 'bl-3',
        title: '3. Bir kechada million ko‘rish!',
        narrationText:
          'Kamron shaharning tomida haqiqatni aytdi va bir soniyada uning kanali butun shaharni zabt etdi!',
        whyHappens: 'Haqiqiy samimiy video hamma ekranlarda paydo bo‘ladi.',
        heroReaction: 'Kamron quvonch bilan qo‘llarini ko‘taradi.',
        duration: 5.0,
        cityId: 'blogger',
        locationMode: 'rooftop',
        timeOfDay: 'sunset',
        weather: 'embers',
        cameraPreset: 'orbit_dramatic',
        animation: 'awaken',
        expression: 'awakened',
        secondaryCast: 'rival_creator',
        secondaryAnimation: 'react_shock',
        hudPriceOrTag: '1M KO‘RISH!',
        enemyType: 'none',
        heroLevelOverride: 12,
        abilityEffect: 'nova_awakening',
        vfxEffect: 'ability_burst',
        transition: 'flash_blue',
        showLevelBanner: true,
        levelBannerText: 'HAQIQAT G‘ALABASI',
      },
    ],
  },
];

export function normalizeCharacter(char: Partial<CharacterConfig> | undefined): CharacterConfig {
  return {
    ...DEFAULT_CHARACTER,
    ...(char || {}),
    bodyType: char?.bodyType || DEFAULT_CHARACTER.bodyType,
    outfitStyle: char?.outfitStyle || DEFAULT_CHARACTER.outfitStyle,
    outfitPattern: char?.outfitPattern || DEFAULT_CHARACTER.outfitPattern,
    headgear: char?.headgear || DEFAULT_CHARACTER.headgear,
    chestBadge: char?.chestBadge || DEFAULT_CHARACTER.chestBadge,
    accessory: char?.accessory || DEFAULT_CHARACTER.accessory,
    walkStyle: char?.walkStyle || DEFAULT_CHARACTER.walkStyle,
    facePreset: char?.facePreset || DEFAULT_CHARACTER.facePreset,
    unlockedAbilities: Array.isArray(char?.unlockedAbilities)
      ? char!.unlockedAbilities
      : DEFAULT_CHARACTER.unlockedAbilities,
  };
}

export function normalizeProject(raw: StudioProject): StudioProject {
  const validCities: CityId[] = ['blogger', 'vaqt', 'mashhur', 'pul', 'sirli', 'sohil', 'muz', 'qum', 'zulmat'];
  const validLocs: LocationMode[] = ['exterior', 'interior', 'rooftop', 'plaza', 'mahalla_table'];
  const safeCity = validCities.includes(raw.cityTheme) ? raw.cityTheme : 'sirli';
  const normalizedHero = normalizeCharacter(raw.character);
  const normalizedRoster =
    Array.isArray(raw.castRoster) && raw.castRoster.length > 0
      ? raw.castRoster.map((c) => normalizeCharacter(c))
      : buildDefaultCastRoster();
  normalizedRoster[0] = normalizedHero;

  return {
    ...raw,
    cityTheme: safeCity,
    character: normalizedHero,
    castRoster: normalizedRoster,
    scenes: (raw.scenes || []).map((sc) => ({
      ...sc,
      cityId: validCities.includes(sc.cityId) ? sc.cityId : safeCity,
      locationMode: sc.locationMode && validLocs.includes(sc.locationMode) ? sc.locationMode : 'exterior',
      secondaryCast: sc.secondaryCast || 'none',
      secondaryAnimation: sc.secondaryAnimation || 'talk',
      groupActors: Array.isArray(sc.groupActors) ? sc.groupActors : [],
      vfxEffect: sc.vfxEffect || 'none',
    })),
  };
}

export function createProjectFromTemplate(template: StoryTemplate, customTitle?: string): StudioProject {
  const now = new Date().toISOString();
  const clonedScenes: SceneItem[] = template.scenes.map((s, idx) => ({
    ...s,
    id: `scene-${Date.now()}-${idx}`,
  }));

  const hero = normalizeCharacter({
    ...DEFAULT_CHARACTER,
    ...(template.heroOverride || {}),
  });
  const roster = buildDefaultCastRoster();
  roster[0] = hero;

  return {
    id: `proj-${Date.now()}`,
    title: customTitle?.trim() || template.title,
    createdAt: now,
    updatedAt: now,
    cityTheme: template.cityTheme,
    aspectRatio: '9:16',
    fps: 30,
    targetDurationSec: getTotalDuration(clonedScenes),
    visualStylePreset: 'cinematic_uzbek',
    story: {
      cityLaw: template.cityLaw,
      mysteryHook: template.mysteryHook,
      twistNote: template.twistNote,
      endingHook: template.endingHook,
      episodeNumber: 1,
    },
    character: hero,
    castRoster: roster,
    scenes: clonedScenes,
    subtitles: createSubtitleLinesFromScenes(clonedScenes),
    subtitleStyle: {
      position: 'bottom',
      theme: 'frosted_gold',
      fontSize: 54,
      showOutline: true,
      uppercase: false,
    },
    audio: {
      narrationFileId: null,
      narrationFileName: null,
      narrationDuration: 0,
      narrationVolume: 1.0,
      narrationOffset: 0,
      musicMood: template.cityTheme === 'blogger' ? 'epic_rise' : 'mystery_pulse',
      customMusicFileId: null,
      customMusicFileName: null,
      musicVolume: 0.32,
      sfxVolume: 0.72,
      sfxCues: [
        { id: `sfx-1`, type: 'portal_whoosh', time: 4.5, volume: 0.7 },
        { id: `sfx-2`, type: 'heartbeat', time: 9.0, volume: 0.8 },
        { id: `sfx-3`, type: 'level_up', time: 14.0, volume: 0.9 },
      ],
    },
  };
}

export function getTotalDuration(scenes: SceneItem[]): number {
  return scenes.reduce((sum, s) => sum + Math.max(1, s.duration), 0);
}

export function getSceneAtTime(
  scenes: SceneItem[],
  timeSec: number
): { scene: SceneItem; index: number; localTime: number; sceneStart: number; sceneProgress: number } {
  if (scenes.length === 0) {
    throw new Error('Project must contain at least one scene');
  }
  const total = getTotalDuration(scenes);
  const clamped = Math.max(0, Math.min(timeSec, Math.max(0, total - 0.0001)));
  let acc = 0;
  for (let i = 0; i < scenes.length; i++) {
    const dur = Math.max(1, scenes[i].duration);
    if (clamped < acc + dur || i === scenes.length - 1) {
      const localTime = Math.max(0, Math.min(dur, clamped - acc));
      return {
        scene: scenes[i],
        index: i,
        localTime,
        sceneStart: acc,
        sceneProgress: localTime / dur,
      };
    }
    acc += dur;
  }
  const last = scenes[scenes.length - 1];
  return {
    scene: last,
    index: scenes.length - 1,
    localTime: last.duration,
    sceneStart: total - last.duration,
    sceneProgress: 1,
  };
}

export function formatTimecode(seconds: number): string {
  const s = Math.max(0, seconds);
  const mins = Math.floor(s / 60);
  const secs = Math.floor(s % 60);
  const tenths = Math.floor((s % 1) * 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}
