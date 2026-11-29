import type { FontId, SurpriseConfig, TextSizeId, ThemeId } from '../types/surprise';

export interface ThemePalette {
  id: ThemeId;
  name: string;
  description: string;
  swatches: [string, string, string];
  bgGradient: string;
  bgHex: string;
  fogHex: string;
  cardBg: string;
  cardBorder: string;
  cardGlow: string;
  textPrimary: string;
  textSecondary: string;
  textAccent: string;
  buttonBg: string;
  buttonText: string;
  buttonGlow: string;
  heartHex: string;
  heartEmissiveHex: string;
  envelopePaperHex: string;
  envelopeLiningHex: string;
  waxSealHex: string;
  ribbonHex: string;
  particleColors: [string, string, string];
}

export const THEMES: Record<ThemeId, ThemePalette> = {
  'blush-romance': {
    id: 'blush-romance',
    name: 'Blush Romance',
    description: 'Rose, deep plum & warm cream glow',
    swatches: ['#280E1E', '#F472B6', '#FFF1F2'],
    bgGradient:
      'radial-gradient(circle at 20% 18%, rgba(244, 114, 182, 0.36) 0%, transparent 46%), radial-gradient(circle at 82% 78%, rgba(225, 29, 72, 0.28) 0%, transparent 48%), radial-gradient(circle at 50% 42%, #5A183D 0%, #2B0D20 55%, #160711 100%)',
    bgHex: '#240B1B',
    fogHex: '#280C1E',
    cardBg: 'rgba(42, 14, 32, 0.72)',
    cardBorder: 'rgba(249, 168, 212, 0.28)',
    cardGlow: '0 24px 70px -15px rgba(244, 114, 182, 0.28)',
    textPrimary: '#FFF5F8',
    textSecondary: '#F5C6D9',
    textAccent: '#F9A8D4',
    buttonBg: 'linear-gradient(135deg, #E11D48 0%, #F472B6 100%)',
    buttonText: '#FFFFFF',
    buttonGlow: '0 12px 35px rgba(244, 114, 182, 0.45)',
    heartHex: '#FB7185',
    heartEmissiveHex: '#9F1239',
    envelopePaperHex: '#FCE7F3',
    envelopeLiningHex: '#F9A8D4',
    waxSealHex: '#BE123C',
    ribbonHex: '#F43F5E',
    particleColors: ['#F9A8D4', '#FDA4AF', '#FFF1F2'],
  },
  'dreamy-lavender': {
    id: 'dreamy-lavender',
    name: 'Dreamy Lavender',
    description: 'Lilac mist, deep violet & twilight pearl',
    swatches: ['#1A1033', '#C084FC', '#FAF5FF'],
    bgGradient:
      'radial-gradient(circle at 22% 18%, rgba(216, 180, 254, 0.32) 0%, transparent 46%), radial-gradient(circle at 80% 75%, rgba(232, 121, 249, 0.26) 0%, transparent 48%), radial-gradient(circle at 50% 42%, #43237A 0%, #211244 55%, #110924 100%)',
    bgHex: '#1C103A',
    fogHex: '#211244',
    cardBg: 'rgba(31, 20, 62, 0.72)',
    cardBorder: 'rgba(216, 180, 254, 0.28)',
    cardGlow: '0 24px 70px -15px rgba(192, 132, 252, 0.28)',
    textPrimary: '#FAF5FF',
    textSecondary: '#DDD6FE',
    textAccent: '#D8B4FE',
    buttonBg: 'linear-gradient(135deg, #9333EA 0%, #C084FC 100%)',
    buttonText: '#FFFFFF',
    buttonGlow: '0 12px 35px rgba(192, 132, 252, 0.45)',
    heartHex: '#C084FC',
    heartEmissiveHex: '#6B21A8',
    envelopePaperHex: '#F3E8FF',
    envelopeLiningHex: '#D8B4FE',
    waxSealHex: '#7E22CE',
    ribbonHex: '#A855F7',
    particleColors: ['#D8B4FE', '#E9D5FF', '#F5D0FE'],
  },
  'peach-glow': {
    id: 'peach-glow',
    name: 'Peach Glow',
    description: 'Warm peach, sunlit coral & soft ivory',
    swatches: ['#2E1510', '#FB923C', '#FFF7ED'],
    bgGradient:
      'radial-gradient(circle at 20% 20%, rgba(253, 186, 116, 0.34) 0%, transparent 46%), radial-gradient(circle at 80% 78%, rgba(251, 113, 133, 0.28) 0%, transparent 48%), radial-gradient(circle at 50% 42%, #5C251C 0%, #331410 55%, #1B0A08 100%)',
    bgHex: '#2C120E',
    fogHex: '#331410',
    cardBg: 'rgba(48, 22, 17, 0.74)',
    cardBorder: 'rgba(253, 186, 116, 0.28)',
    cardGlow: '0 24px 70px -15px rgba(251, 146, 60, 0.26)',
    textPrimary: '#FFF8F1',
    textSecondary: '#FED7AA',
    textAccent: '#FDBA74',
    buttonBg: 'linear-gradient(135deg, #F43F5E 0%, #FB923C 100%)',
    buttonText: '#FFFFFF',
    buttonGlow: '0 12px 35px rgba(251, 146, 60, 0.42)',
    heartHex: '#FB7185',
    heartEmissiveHex: '#C2410C',
    envelopePaperHex: '#FFEDD5',
    envelopeLiningHex: '#FDBA74',
    waxSealHex: '#E11D48',
    ribbonHex: '#F97316',
    particleColors: ['#FDBA74', '#FDA4AF', '#FFF7ED'],
  },
  'moonlit-ocean': {
    id: 'moonlit-ocean',
    name: 'Moonlit Ocean',
    description: 'Midnight sea, soft teal & starlight cyan',
    swatches: ['#091A2E', '#2DD4BF', '#F0F9FF'],
    bgGradient:
      'radial-gradient(circle at 20% 18%, rgba(94, 234, 212, 0.26) 0%, transparent 46%), radial-gradient(circle at 82% 76%, rgba(56, 189, 248, 0.28) 0%, transparent 48%), radial-gradient(circle at 50% 42%, #133A63 0%, #091E36 55%, #05101F 100%)',
    bgHex: '#081B30',
    fogHex: '#091E36',
    cardBg: 'rgba(10, 30, 52, 0.74)',
    cardBorder: 'rgba(103, 232, 249, 0.26)',
    cardGlow: '0 24px 70px -15px rgba(45, 212, 191, 0.26)',
    textPrimary: '#F0F9FF',
    textSecondary: '#BAE6FD',
    textAccent: '#5EEAD4',
    buttonBg: 'linear-gradient(135deg, #0D9488 0%, #38BDF8 100%)',
    buttonText: '#FFFFFF',
    buttonGlow: '0 12px 35px rgba(56, 189, 248, 0.42)',
    heartHex: '#2DD4BF',
    heartEmissiveHex: '#0F766E',
    envelopePaperHex: '#E0F2FE',
    envelopeLiningHex: '#7DD3FC',
    waxSealHex: '#0284C7',
    ribbonHex: '#14B8A6',
    particleColors: ['#5EEAD4', '#7DD3FC', '#F0F9FF'],
  },
};

export interface FontPairing {
  id: FontId;
  name: string;
  subtitle: string;
  bodyFont: string;
  displayFont: string;
}

export const FONTS: Record<FontId, FontPairing> = {
  elegant: {
    id: 'elegant',
    name: 'Elegant',
    subtitle: 'DM Sans + Playfair Display',
    bodyFont: "'DM Sans', system-ui, sans-serif",
    displayFont: "'Playfair Display', Georgia, serif",
  },
  dreamy: {
    id: 'dreamy',
    name: 'Dreamy',
    subtitle: 'Nunito + Cormorant Garamond',
    bodyFont: "'Nunito', system-ui, sans-serif",
    displayFont: "'Cormorant Garamond', Georgia, serif",
  },
  modern: {
    id: 'modern',
    name: 'Modern',
    subtitle: 'Manrope + Fraunces',
    bodyFont: "'Manrope', system-ui, sans-serif",
    displayFont: "'Fraunces', Georgia, serif",
  },
};

export interface TextSizeScale {
  id: TextSizeId;
  label: string;
  heroHeading: string;
  sectionHeading: string;
  bodyText: string;
  timerDigit: string;
}

export const TEXT_SIZES: Record<TextSizeId, TextSizeScale> = {
  small: {
    id: 'small',
    label: 'Small',
    heroHeading: 'clamp(2rem, 4vw, 3.25rem)',
    sectionHeading: 'clamp(1.6rem, 3vw, 2.35rem)',
    bodyText: '0.95rem',
    timerDigit: 'clamp(1.85rem, 4vw, 2.85rem)',
  },
  medium: {
    id: 'medium',
    label: 'Medium',
    heroHeading: 'clamp(2.45rem, 4.8vw, 4rem)',
    sectionHeading: 'clamp(1.85rem, 3.5vw, 2.85rem)',
    bodyText: '1.08rem',
    timerDigit: 'clamp(2.2rem, 4.8vw, 3.4rem)',
  },
  large: {
    id: 'large',
    label: 'Large',
    heroHeading: 'clamp(2.85rem, 5.5vw, 4.65rem)',
    sectionHeading: 'clamp(2.1rem, 4vw, 3.35rem)',
    bodyText: '1.2rem',
    timerDigit: 'clamp(2.5rem, 5.4vw, 3.9rem)',
  },
};

export const DEFAULT_SURPRISE_CONFIG: SurpriseConfig = {
  startDate: '2026-11-23',
  startTime: '06:52',
  timezone: 'Asia/Kolkata',
  welcomeHeading: 'Hey, Beautiful! ♡',
  welcomeSubtitle: 'A little surprise, made just for you.',
  enterButtonText: 'Can you enter your surprise?',
  timerHeading: 'Our Story Started Here ✨',
  timerSubtitle: 'Every second holds a memory.',
  messageHeading: 'A Little Message For You 💌',
  specialMessage:
    'From that quiet morning when everything softly shifted, every ordinary hour has turned into something worth keeping.\n\nThank you for the warmth in your voice, the calm in your laughter, and every unhurried moment we have shared since.',
  finalButtonText: 'Keep this smile ♡',
  finalNote:
    'No matter how many days pass on this clock, you will always be my favorite chapter. Keep smiling — today and every tomorrow.',
  theme: 'blush-romance',
  font: 'elegant',
  textSize: 'medium',
  sounds: {
    bgMusicVolume: 0.35,
  },
  pages: {
    welcome: true,
    envelope: true,
    counter: true,
    message: true,
    photos: true,
    finalSurprise: true,
  },
};

function hexToRgb(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return [r, g, b];
}

function darkenHex(hex: string, factor: number): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  const [r, g, b] = rgb.map((c) => Math.max(0, Math.min(255, Math.round(c * factor))));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

export function resolveThemePalette(config: SurpriseConfig): ThemePalette {
  const base = THEMES[config.theme] || THEMES['blush-romance'];
  const customAccent = config.customColors?.accentHex;
  const customBg = config.customColors?.bgHex;

  const accentRgb = customAccent ? hexToRgb(customAccent) : null;
  const bgRgb = customBg ? hexToRgb(customBg) : null;

  if (!accentRgb && !bgRgb) return base;

  const accentHex = accentRgb && customAccent ? customAccent : base.heartHex;
  const accentDark = darkenHex(accentHex, 0.58);
  const [ar, ag, ab] = accentRgb ?? hexToRgb(base.heartHex) ?? [244, 114, 182];

  const effectiveBgHex = bgRgb && customBg ? customBg : base.bgHex;
  const bgDark = darkenHex(effectiveBgHex, 0.52);
  const bgMid = darkenHex(effectiveBgHex, 0.88);
  const [br, bg, bb] = bgRgb ?? hexToRgb(base.bgHex) ?? [40, 14, 30];

  return {
    ...base,
    bgHex: effectiveBgHex,
    fogHex: effectiveBgHex,
    bgGradient: `radial-gradient(circle at 20% 18%, rgba(${ar}, ${ag}, ${ab}, 0.34) 0%, transparent 46%), radial-gradient(circle at 82% 78%, rgba(${ar}, ${ag}, ${ab}, 0.24) 0%, transparent 48%), radial-gradient(circle at 50% 42%, ${effectiveBgHex} 0%, ${bgMid} 55%, ${bgDark} 100%)`,
    cardBg: `rgba(${Math.min(255, br + 12)}, ${Math.min(255, bg + 6)}, ${Math.min(255, bb + 12)}, 0.74)`,
    cardBorder: `rgba(${ar}, ${ag}, ${ab}, 0.32)`,
    cardGlow: `0 24px 70px -15px rgba(${ar}, ${ag}, ${ab}, 0.3)`,
    textAccent: accentHex,
    buttonBg: `linear-gradient(135deg, ${accentDark} 0%, ${accentHex} 100%)`,
    buttonGlow: `0 12px 35px rgba(${ar}, ${ag}, ${ab}, 0.45)`,
    heartHex: accentHex,
    heartEmissiveHex: accentDark,
    waxSealHex: accentDark,
    ribbonHex: accentHex,
    particleColors: [accentHex, base.particleColors[1], base.particleColors[2]],
  };
}

export const DEFAULT_DEMO_PHOTOS = [
  {
    id: 'demo-1',
    url: '/src/assets/images/memory_sunset_walk_1795919792810.jpg',
    caption: 'Golden hour by the water — the quiet walk we never wanted to end.',
    displayOrder: 0,
  },
  {
    id: 'demo-2',
    url: '/src/assets/images/memory_lantern_evening_1795919793764.jpg',
    caption: 'Warm tea, lantern glow, and hours that felt like minutes.',
    displayOrder: 1,
  },
  {
    id: 'demo-3',
    url: '/src/assets/images/memory_botanical_rain_1795919793518.jpg',
    caption: 'Peonies after the soft morning rain inside the glasshouse.',
    displayOrder: 2,
  },
  {
    id: 'demo-4',
    url: '/src/assets/images/memory_starlight_picnic_1795919794365.jpg',
    caption: 'Under a sky full of quiet stars, wishing time would slow down.',
    displayOrder: 3,
  },
];
