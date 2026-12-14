import rawContent from '../content/homepage.json' with { type: 'json' };

export const SUPPORTED_LOCALES = ['ru', 'tr', 'kk', 'en'] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'ru';

export const LOCALE_PATHS: Record<Locale, string> = {
  ru: '/',
  tr: '/tr/',
  kk: '/kk/',
  en: '/en/',
};

export const LOCALE_LABELS: Record<Locale, string> = {
  ru: 'RU',
  tr: 'TR',
  kk: 'KK',
  en: 'EN',
};

export interface NavItem {
  label: string;
  href: string;
}

export interface RouteItem {
  id: string;
  originCode: 'tr' | 'cn';
  fromCode: string;
  toCode: string;
  origin: string;
  destination: string;
  title: string;
  summary: string;
  detail: string;
  modes: string[];
}

export interface HeroOriginSegment {
  code: string;
  name: string;
  hub: string;
  badge: string;
  modes: string[];
  statusText: string;
}

export interface HeroDestinationSegment {
  id: string;
  routeId: string;
  origins: ('tr' | 'cn')[];
  code: string;
  name: string;
  sub: string;
  modes: string;
  statusText: string;
}

export interface HubTelemetryCard {
  badge: string;
  modes: string;
  fromLabel: string;
  fromCode: string;
  fromSub: string;
  arcLabel: string;
  toLabel: string;
  toCode: string;
  toSub: string;
  footerLeft: string;
  footerRight: string;
}

export interface SegmentItem {
  title: string;
  text: string;
  image: string;
}

export interface ValueItem {
  icon: string;
  title: string;
  text: string;
}

export interface StatItem {
  value: string;
  suffix: string;
  label: string;
}

export interface PhoneItem {
  city: string;
  value: string;
}

export interface LocaleContent {
  seo: { title: string; description: string };
  brand: { name: string; tagline: string };
  header: {
    nav: NavItem[];
    ctaLabel: string;
    ctaHref: string;
    menuLabel: string;
    localeLabel: string;
  };
  hero: {
    eyebrow: string;
    title: string;
    subtitle: string;
    primaryCta: string;
    primaryHref: string;
    secondaryCta: string;
    secondaryHref: string;
    imageAlt: string;
    rotatingWords: string[];
    highlights: string[];
    hubCards: [HubTelemetryCard, HubTelemetryCard];
    networkLabel: string;
    turkeySegment: HeroOriginSegment;
    chinaSegment: HeroOriginSegment;
    destinationsLabel: string;
    destinations: HeroDestinationSegment[];
  };
  routes: {
    eyebrow: string;
    title: string;
    lead: string;
    ctaLabel: string;
    detailsLabel: string;
    filters: {
      all: string;
      tr: string;
      cn: string;
    };
    items: RouteItem[];
  };
  services: {
    eyebrow: string;
    title: string;
    lead: string;
    segments: SegmentItem[];
    pillars: SegmentItem[];
  };
  mission: {
    eyebrow: string;
    title: string;
    lead: string;
    missionLabel: string;
    missionText: string;
    visionLabel: string;
    visionText: string;
    imageAlt: string;
  };
  values: {
    eyebrow: string;
    title: string;
    lead: string;
    items: ValueItem[];
  };
  stats: {
    eyebrow: string;
    title: string;
    items: StatItem[];
  };
  calculatorPlaceholder: {
    eyebrow: string;
    title: string;
    text: string;
    primaryCta: string;
    primaryHref: string;
    secondaryCta: string;
    demoNotice: string;
    previewCorridorLabel: string;
    previewWeightLabel: string;
    previewVolumeLabel: string;
    previewTag: string;
  };
  contacts: {
    eyebrow: string;
    title: string;
    lead: string;
    istanbulLabel: string;
    istanbulAddress: string;
    mapShowLabel: string;
    mapHideLabel: string;
    mapLat: string;
    mapLng: string;
    channelsLabel: string;
    whatsappLabel: string;
    telegramLabel: string;
    demoReply: string;
    emailLabel: string;
    emailValue: string;
    phonesLabel: string;
    phones: PhoneItem[];
  };
  footer: {
    copyright: string;
    note: string;
  };
}

export type ContentDocument = Record<Locale, LocaleContent>;

export interface AlternateLink {
  locale: Locale;
  href: string;
  label: string;
}

export interface HomepageViewModel extends LocaleContent {
  locale: Locale;
  path: string;
  alternates: AlternateLink[];
}

const REQUIRED_SECTIONS: (keyof LocaleContent)[] = [
  'seo',
  'brand',
  'header',
  'hero',
  'routes',
  'services',
  'mission',
  'values',
  'stats',
  'calculatorPlaceholder',
  'contacts',
  'footer',
];

const EXPECTED_STATS = ['1500', '3000', '20', '39'];

const FORBIDDEN_SUBSTRINGS = [
  'darque',
  'darquelogistics',
  'centennial',
  'valeo',
  'orhan holding',
  'ti automotive',
];

const FORBIDDEN_WORDS = [
  'iata',
  'utikad',
  'wwpc',
  'tio',
  'gla',
  'izmir',
  'ankara',
  'bursa',
  'paris',
  'измир',
  'анкара',
  'бурса',
  'париж',
];

function normalizeForMarkerScan(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/\u0131/g, 'i')
    .toLowerCase();
}

function collectStrings(node: unknown, out: string[] = [], key = ''): string[] {
  if (typeof node === 'string') {
    if (key !== 'suffix') out.push(node);
  } else if (Array.isArray(node)) {
    for (const item of node) collectStrings(item, out, key);
  } else if (node && typeof node === 'object') {
    for (const [k, value] of Object.entries(node)) collectStrings(value, out, k);
  }
  return out;
}

export function validateContentDocument(doc: unknown): asserts doc is ContentDocument {
  if (!doc || typeof doc !== 'object') {
    throw new Error('Content document must be an object');
  }
  const record = doc as Record<string, unknown>;

  for (const locale of SUPPORTED_LOCALES) {
    const entry = record[locale] as Partial<LocaleContent> | undefined;
    if (!entry || typeof entry !== 'object') {
      throw new Error(`Missing locale "${locale}" in content document`);
    }
    for (const section of REQUIRED_SECTIONS) {
      if (!entry[section] || typeof entry[section] !== 'object') {
        throw new Error(`Missing section "${section}" in locale "${locale}"`);
      }
    }
    if (!Array.isArray(entry.hero?.rotatingWords) || entry.hero.rotatingWords.length < 3) {
      throw new Error(`Locale "${locale}" must define at least 3 hero rotatingWords`);
    }
    if (!Array.isArray(entry.hero?.destinations) || entry.hero.destinations.length !== 6) {
      throw new Error(`Locale "${locale}" must define 6 hero destination segments`);
    }
    if (!Array.isArray(entry.routes?.items) || entry.routes.items.length !== 5) {
      throw new Error(`Locale "${locale}" must define 5 routes`);
    }
    if (!Array.isArray(entry.services?.segments) || entry.services.segments.length !== 3) {
      throw new Error(`Locale "${locale}" must define 3 service segments`);
    }
    if (!Array.isArray(entry.services?.pillars) || entry.services.pillars.length !== 3) {
      throw new Error(`Locale "${locale}" must define 3 service pillars`);
    }
    if (!Array.isArray(entry.values?.items) || entry.values.items.length !== 6) {
      throw new Error(`Locale "${locale}" must define 6 values`);
    }
    if (!Array.isArray(entry.contacts?.phones) || entry.contacts.phones.length === 0) {
      throw new Error(`Locale "${locale}" must define at least 1 phone entry`);
    }
    const statValues = entry.stats?.items?.map((s) => s.value) ?? [];
    if (statValues.join(',') !== EXPECTED_STATS.join(',')) {
      throw new Error(`Locale "${locale}" stats must match ${EXPECTED_STATS.join(',')}`);
    }
    const strings = collectStrings(entry);
    if (strings.some((s) => s.trim() === '')) {
      throw new Error(`Locale "${locale}" contains an empty string field`);
    }
    const normalized = normalizeForMarkerScan(strings.join(' '));
    for (const marker of FORBIDDEN_SUBSTRINGS) {
      if (normalized.includes(marker)) {
        throw new Error(`Forbidden reference marker "${marker}" found in locale "${locale}"`);
      }
    }
    for (const word of FORBIDDEN_WORDS) {
      if (new RegExp(`(?<!\\p{L})${word}(?!\\p{L})`, 'u').test(normalized)) {
        throw new Error(`Forbidden reference marker "${word}" found in locale "${locale}"`);
      }
    }
  }
}

export function getHomepageContent(
  locale: Locale,
  doc: unknown = rawContent
): HomepageViewModel {
  validateContentDocument(doc);
  const content = doc[locale];
  const alternates: AlternateLink[] = SUPPORTED_LOCALES.map((code) => ({
    locale: code,
    href: LOCALE_PATHS[code],
    label: LOCALE_LABELS[code],
  }));

  return {
    ...content,
    locale,
    path: LOCALE_PATHS[locale],
    alternates,
  };
}
