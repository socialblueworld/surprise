export type ThemeId =
  | 'blush-romance'
  | 'dreamy-lavender'
  | 'peach-glow'
  | 'moonlit-ocean';

export type FontId = 'elegant' | 'dreamy' | 'modern';

export type TextSizeId = 'small' | 'medium' | 'large';

export type SoundSlot =
  | 'enterSurprise'
  | 'envelopeOpen'
  | 'teddyReveal'
  | 'photoMemory'
  | 'finalSurprise'
  | 'keepSmile';

export interface SurprisePhoto {
  id: string;
  url: string;
  caption: string;
  displayOrder: number;
}

export interface SurpriseSounds {
  enterSurprise?: string;
  envelopeOpen?: string;
  teddyReveal?: string;
  photoMemory?: string;
  finalSurprise?: string;
  keepSmile?: string;
  backgroundMusic?: string;
  bgMusicVolume: number;
}

export interface SurprisePageToggles {
  welcome: boolean;
  envelope: boolean;
  counter: boolean;
  message: boolean;
  photos: boolean;
  finalSurprise: boolean;
}

export interface CustomThemeColors {
  accentHex?: string;
  bgHex?: string;
}

export interface SurpriseConfig {
  startDate: string; // YYYY-MM-DD
  startTime: string; // HH:mm (24h, interpreted in Asia/Kolkata IST)
  timezone: string; // 'Asia/Kolkata'
  welcomeHeading: string;
  welcomeSubtitle: string;
  enterButtonText: string;
  timerHeading: string;
  timerSubtitle: string;
  messageHeading: string;
  specialMessage: string;
  finalButtonText: string;
  finalNote: string;
  theme: ThemeId;
  font: FontId;
  textSize: TextSizeId;
  sounds: SurpriseSounds;
  pages: SurprisePageToggles;
  customColors?: CustomThemeColors;
}

export interface Surprise {
  id: string;
  slug: string;
  recipientName: string;
  title: string;
  isActive: boolean;
  config: SurpriseConfig;
  photos: SurprisePhoto[];
  createdAt: string;
  updatedAt: string;
}

export type SurpriseInput = Omit<Surprise, 'id' | 'createdAt' | 'updatedAt'>;
