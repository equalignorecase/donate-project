export type SocialPlatform = 'discord' | 'tiktok' | 'youtube' | 'twitch' | 'instagram' | 'x';
export type HeroPosition = 'top' | 'center' | 'bottom';

export interface SocialLinkItem {
  key: string;
  platform: SocialPlatform;
  label: string;
  url: string;
}

export interface DonatePageProfile {
  name: string;
  handle: string;
  bio: string;
  avatarUrl: string;
  heroUrl: string;
  heroPosition: HeroPosition;
  formTitle: string;
  accentColor: string;
  quickAmounts: number[];
  showGoal: boolean;
  showRanking: boolean;
  showGuide: boolean;
  showSteps: boolean;
  social: {
    discord: string;
    tiktok: string;
    youtube: string;
    twitch: string;
    instagramOrX: string;
  };
  socialLinks: SocialLinkItem[];
}

export const DONATE_PAGE_DEFAULTS = {
  name: 'localhostvlr',
  handle: '@localhostvlr',
  bio: 'ชื่อนัฐนะครับ ชอบเล่น VALORANT\nขอบพระคุณที่สนับสนุนครับ',
  avatarUrl: '/avatar.png',
  heroUrl: 'https://wallpapercat.com/w/full/b/2/c/5827240.jpg',
  heroPosition: 'center' as HeroPosition,
  formTitle: '',
  accentColor: '#8B5CF6',
  quickAmounts: '5, 10, 20, 50, 100, 500',
  showGoal: 'true',
  showRanking: 'true',
  showGuide: 'true',
  showSteps: 'true',
} as const;

export const DONATE_PAGE_SETTING_KEYS = {
  name: 'donate_page_name',
  handle: 'donate_page_handle',
  bio: 'donate_page_bio',
  avatarUrl: 'donate_page_avatar_url',
  heroUrl: 'donate_page_hero_url',
  heroPosition: 'donate_page_hero_position',
  formTitle: 'donate_page_form_title',
  accentColor: 'donate_page_accent_color',
  quickAmounts: 'donate_page_quick_amounts',
  showGoal: 'donate_page_show_goal',
  showRanking: 'donate_page_show_ranking',
  showGuide: 'donate_page_show_guide',
  showSteps: 'donate_page_show_steps',
  socialDiscord: 'donate_page_social_discord',
  socialTiktok: 'donate_page_social_tiktok',
  socialYoutube: 'donate_page_social_youtube',
  socialTwitch: 'donate_page_social_twitch',
  socialInstagramOrX: 'donate_page_social_x_ig',
} as const;

export const DONATE_PAGE_ACCENT_PRESETS = [
  { name: 'Violet', color: '#8B5CF6' },
  { name: 'Rose', color: '#F43F5E' },
  { name: 'Sky', color: '#0EA5E9' },
  { name: 'Emerald', color: '#10B981' },
  { name: 'Amber', color: '#F59E0B' },
  { name: 'Fuchsia', color: '#D946EF' },
] as const;

export function heroPositionToObjectPosition(pos: HeroPosition): string {
  if (pos === 'top') return 'center 15%';
  if (pos === 'bottom') return 'center 75%';
  return 'center 40%';
}

export function sanitizeHexColor(raw: unknown, fallback = DONATE_PAGE_DEFAULTS.accentColor): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toUpperCase();
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const [r, g, b] = trimmed.slice(1).split('');
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return fallback;
}

export function parseQuickAmounts(raw: unknown): number[] {
  const fallback = [5, 10, 20, 50, 100, 500];
  if (typeof raw !== 'string' || !raw.trim()) return fallback;
  const nums = raw
    .split(/[,\s]+/)
    .map((part) => Number(part.trim()))
    .filter((n) => Number.isFinite(n) && n >= 1 && n <= 1000000)
    .map((n) => Math.round(n * 100) / 100);
  const unique = Array.from(new Set(nums)).slice(0, 8);
  return unique.length > 0 ? unique : fallback;
}

export function buildDonateAccentVars(accentColor: string): Record<string, string> {
  const hex = sanitizeHexColor(accentColor);
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const darken = (v: number) => Math.max(0, Math.round(v * 0.82));
  const lighten = (v: number) => Math.min(255, Math.round(v + (255 - v) * 0.28));
  const darkerHex = `#${[darken(r), darken(g), darken(b)].map((n) => n.toString(16).padStart(2, '0')).join('')}`;
  const lighterHex = `#${[lighten(r), lighten(g), lighten(b)].map((n) => n.toString(16).padStart(2, '0')).join('')}`;
  return {
    '--accent': hex,
    '--accent-border': hex,
    '--accent-text': lighterHex,
    '--accent-line': `rgba(${r}, ${g}, ${b}, 0.34)`,
    '--accent-soft': `rgba(${r}, ${g}, ${b}, 0.1)`,
    '--selected': `rgba(${r}, ${g}, ${b}, 0.14)`,
    '--cta-start': hex,
    '--cta-end': darkerHex,
    '--glow': `rgba(${r}, ${g}, ${b}, 0.28)`,
    '--focus-ring': `rgba(${r}, ${g}, ${b}, 0.22)`,
  };
}

/**
 * Validate and normalize URLs entered in the Donate Page CMS.
 * Allows http(s) URLs, and optionally app-relative paths starting with `/`.
 */
export function sanitizePublicUrl(raw: unknown, allowRelative = false): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 1000) return '';

  if (allowRelative && trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }

  return '';
}

function detectSocialFivePlatform(url: string): { platform: SocialPlatform; label: string } {
  try {
    const host = new URL(url).hostname.toLowerCase();
    if (host === 'x.com' || host.endsWith('.x.com') || host === 'twitter.com' || host.endsWith('.twitter.com')) {
      return { platform: 'x', label: 'X (Twitter)' };
    }
  } catch {}
  return { platform: 'instagram', label: 'Instagram' };
}

export function getDonatePageProfile(
  settings?: Record<string, string | number | boolean | undefined> | null
): DonatePageProfile {
  const s = settings || {};
  const hasKey = (k: string) => Object.prototype.hasOwnProperty.call(s, k) && s[k] !== undefined;

  const rawName = hasKey(DONATE_PAGE_SETTING_KEYS.name) ? String(s[DONATE_PAGE_SETTING_KEYS.name] ?? '').trim() : '';
  const name = (rawName || DONATE_PAGE_DEFAULTS.name).slice(0, 60);

  const handle = hasKey(DONATE_PAGE_SETTING_KEYS.handle)
    ? String(s[DONATE_PAGE_SETTING_KEYS.handle] ?? '').trim().slice(0, 60)
    : DONATE_PAGE_DEFAULTS.handle;

  const bio = hasKey(DONATE_PAGE_SETTING_KEYS.bio)
    ? String(s[DONATE_PAGE_SETTING_KEYS.bio] ?? '').trim().slice(0, 300)
    : DONATE_PAGE_DEFAULTS.bio;

  const rawAvatar = hasKey(DONATE_PAGE_SETTING_KEYS.avatarUrl)
    ? sanitizePublicUrl(s[DONATE_PAGE_SETTING_KEYS.avatarUrl], true)
    : DONATE_PAGE_DEFAULTS.avatarUrl;
  const avatarUrl = rawAvatar || DONATE_PAGE_DEFAULTS.avatarUrl;

  const heroUrl = hasKey(DONATE_PAGE_SETTING_KEYS.heroUrl)
    ? sanitizePublicUrl(s[DONATE_PAGE_SETTING_KEYS.heroUrl], true)
    : DONATE_PAGE_DEFAULTS.heroUrl;

  const discord = sanitizePublicUrl(s[DONATE_PAGE_SETTING_KEYS.socialDiscord], false);
  const tiktok = sanitizePublicUrl(s[DONATE_PAGE_SETTING_KEYS.socialTiktok], false);
  const youtube = sanitizePublicUrl(s[DONATE_PAGE_SETTING_KEYS.socialYoutube], false);
  const twitch = sanitizePublicUrl(s[DONATE_PAGE_SETTING_KEYS.socialTwitch], false);
  const instagramOrX = sanitizePublicUrl(s[DONATE_PAGE_SETTING_KEYS.socialInstagramOrX], false);

  const socialLinks: SocialLinkItem[] = [];
  if (discord) socialLinks.push({ key: 'discord', platform: 'discord', label: 'Discord', url: discord });
  if (tiktok) socialLinks.push({ key: 'tiktok', platform: 'tiktok', label: 'TikTok', url: tiktok });
  if (youtube) socialLinks.push({ key: 'youtube', platform: 'youtube', label: 'YouTube', url: youtube });
  if (twitch) socialLinks.push({ key: 'twitch', platform: 'twitch', label: 'Twitch', url: twitch });
  if (instagramOrX) {
    const fifth = detectSocialFivePlatform(instagramOrX);
    socialLinks.push({ key: 'x_ig', platform: fifth.platform, label: fifth.label, url: instagramOrX });
  }

  const rawHeroPos = String(s[DONATE_PAGE_SETTING_KEYS.heroPosition] ?? DONATE_PAGE_DEFAULTS.heroPosition).trim();
  const heroPosition: HeroPosition =
    rawHeroPos === 'top' || rawHeroPos === 'bottom' ? rawHeroPos : 'center';

  const formTitle = hasKey(DONATE_PAGE_SETTING_KEYS.formTitle)
    ? String(s[DONATE_PAGE_SETTING_KEYS.formTitle] ?? '').trim().slice(0, 80)
    : '';

  const accentColor = sanitizeHexColor(s[DONATE_PAGE_SETTING_KEYS.accentColor], DONATE_PAGE_DEFAULTS.accentColor);
  const quickAmounts = parseQuickAmounts(s[DONATE_PAGE_SETTING_KEYS.quickAmounts]);

  const toBool = (k: string, def = true) => {
    if (!hasKey(k)) return def;
    const val = String(s[k]).trim().toLowerCase();
    return val !== 'false' && val !== '0';
  };

  const showGoal = toBool(DONATE_PAGE_SETTING_KEYS.showGoal, true);
  const showRanking = toBool(DONATE_PAGE_SETTING_KEYS.showRanking, true);
  const showGuide = toBool(DONATE_PAGE_SETTING_KEYS.showGuide, true);
  const showSteps = toBool(DONATE_PAGE_SETTING_KEYS.showSteps, true);

  return {
    name,
    handle,
    bio,
    avatarUrl,
    heroUrl,
    heroPosition,
    formTitle,
    accentColor,
    quickAmounts,
    showGoal,
    showRanking,
    showGuide,
    showSteps,
    social: { discord, tiktok, youtube, twitch, instagramOrX },
    socialLinks,
  };
}
