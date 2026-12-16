import {
  AccountSaleStatus,
  Language,
  MarketplaceCurrency,
  MarketplaceListingCategory,
  MarketplaceRequestCategory,
} from '../types/loreverse';

export const ACCOUNT_SUPPORTED_GAMES = [
  'Genshin Impact',
  'Honkai: Star Rail',
  'Zenless Zone Zero',
  'PUBG',
  'Mobile Legends',
  'Roblox',
  'Other',
] as const;

export const SERVER_REGIONS = [
  'Asia',
  'Europe',
  'America',
  'TW / HK / MO',
  'SEA',
  'Global',
] as const;

const SENSITIVE_CREDENTIAL_PATTERNS: RegExp[] = [
  /\b(password|passwd|pwd)\s*[:=]\s*\S+/i,
  /\b(otp|2fa|two[- ]?factor)\s*(code|pin)?\s*[:=]?\s*[0-9]{4,8}/i,
  /\b(recovery|backup)\s*(code|codes|key|phrase)\b/i,
  /\bseed\s*phrase\b/i,
  /\bpin\s*code\s*[:=]\s*[0-9]{4,8}/i,
  /(нууц\s*үг|нэвтрэх\s*код|сэргээх\s*код|нэг\s*удаагийн\s*код|пин\s*код)\s*[:=\-]?\s*\S+/i,
];

export function containsSensitiveCredentials(text: string): boolean {
  if (!text) return false;
  return SENSITIVE_CREDENTIAL_PATTERNS.some((pattern) => pattern.test(text));
}

export function validateNoSensitiveCredentials(
  fields: (string | undefined)[],
  language: Language,
): string | null {
  for (const field of fields) {
    if (field && containsSensitiveCredentials(field)) {
      return language === 'mn'
        ? 'Аюулгүй байдлын шаардлага: Нууц үг, OTP, сэргээх код (recovery code) зэрэг нэвтрэх мэдээллийг зар болон хүсэлт дээр бичихийг хориглоно.'
        : 'Security violation: Passwords, OTP codes, recovery codes, or private login credentials must never be included in listings or requests.';
    }
  }
  return null;
}

export function sanitizeImageUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith('/src/assets/')) {
    return trimmed;
  }

  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }

  return null;
}

export async function readImageFileAsDataUrl(file: File, language: Language): Promise<string> {
  const allowedTypes = ['image/png', 'image/jpeg', 'image/webp'];
  if (!allowedTypes.includes(file.type)) {
    throw new Error(
      language === 'mn'
        ? 'Зөвхөн PNG, JPG эсвэл WebP зураг оруулах боломжтой.'
        : 'Only PNG, JPG, or WebP images are supported.',
    );
  }
  const maxBytes = 2 * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new Error(
      language === 'mn'
        ? 'Зургийн хэмжээ 2MB-ээс ихгүй байх ёстой.'
        : 'Each image must be 2MB or smaller.',
    );
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const safe = sanitizeImageUrl(result);
      if (!safe) {
        reject(
          new Error(
            language === 'mn' ? 'Зургийг уншиж чадсангүй.' : 'Could not validate image file.',
          ),
        );
        return;
      }
      resolve(safe);
    };
    reader.onerror = () => {
      reject(
        new Error(
          language === 'mn' ? 'Зураг унших үед алдаа гарлаа.' : 'Failed to read image file.',
        ),
      );
    };
    reader.readAsDataURL(file);
  });
}

export interface ListingDraftInput {
  category: MarketplaceListingCategory;
  title: string;
  description: string;
  gameName: string;
  price: number;
  currency: MarketplaceCurrency;
  imageUrls: string[];
  contactMethod: string;
  location?: string;
  expiresAt: string;
  serverRegion?: string;
  accountLevel?: string;
  accountRank?: string;
  characterSkinDetails?: string;
  saleStatus?: AccountSaleStatus;
}

export function validateListingInput(
  input: ListingDraftInput,
  language: Language,
): string | null {
  const isMn = language === 'mn';
  if (input.title.trim().length < 3 || input.title.trim().length > 160) {
    return isMn
      ? 'Гарчиг 3-160 тэмдэгт урттай байх ёстой.'
      : 'Title must be between 3 and 160 characters.';
  }
  if (input.gameName.trim().length < 2) {
    return isMn ? 'Тоглоомын нэрийг оруулна уу.' : 'Please specify the game name.';
  }
  if (input.description.trim().length < 10) {
    return isMn
      ? 'Тайлбар дор хаяж 10 тэмдэгт байх ёстой.'
      : 'Description must be at least 10 characters.';
  }
  if (!Number.isFinite(input.price) || input.price < 0) {
    return isMn ? 'Үнэ зөв эерэг тоо байх ёстой.' : 'Price must be a valid non-negative number.';
  }
  if (input.contactMethod.trim().length < 3) {
    return isMn
      ? 'Холбоо барих аргыг зөв оруулна уу.'
      : 'Please provide a valid contact method.';
  }
  const expTime = parseExpirationTimestamp(input.expiresAt);
  if (Number.isNaN(expTime) || expTime <= Date.now()) {
    return isMn
      ? 'Хүчинтэй хугацаа ирээдүйн огноо байх ёстой.'
      : 'Expiration date must be in the future.';
  }
  if (input.imageUrls.length > 6) {
    return isMn
      ? 'Нэг зард хамгийн ихдээ 6 зураг оруулна.'
      : 'Maximum of 6 images per listing.';
  }
  for (const url of input.imageUrls) {
    if (!sanitizeImageUrl(url)) {
      return isMn
        ? 'Зөвхөн хүчинтэй http/https зургийн холбоос эсвэл зураг файл ашиглана уу.'
        : 'All images must use valid http/https URLs or supported image uploads.';
    }
  }
  if (input.category === 'account') {
    if (!input.serverRegion?.trim() || !input.accountLevel?.trim()) {
      return isMn
        ? 'Account зард Server/Region болон Account Level заавал бөглөнө үү.'
        : 'Account listings require Server / Region and Account Level.';
    }
  }

  return validateNoSensitiveCredentials(
    [
      input.title,
      input.description,
      input.contactMethod,
      input.characterSkinDetails,
      input.location,
    ],
    language,
  );
}

export interface RequestDraftInput {
  category: MarketplaceRequestCategory;
  title: string;
  gameName: string;
  description: string;
  budgetMin: number;
  budgetMax: number;
  currency: MarketplaceCurrency;
  imageUrl?: string;
  contactMethod: string;
  expiresAt: string;
}

export function validateRequestInput(
  input: RequestDraftInput,
  language: Language,
): string | null {
  const isMn = language === 'mn';
  if (input.title.trim().length < 3 || input.title.trim().length > 160) {
    return isMn
      ? 'Хүсэлтийн гарчиг 3-160 тэмдэгт байх ёстой.'
      : 'Request title must be between 3 and 160 characters.';
  }
  if (input.gameName.trim().length < 2) {
    return isMn ? 'Тоглоомын нэрийг оруулна уу.' : 'Please specify the game name.';
  }
  if (input.description.trim().length < 10) {
    return isMn
      ? 'Тайлбар дор хаяж 10 тэмдэгт байх ёстой.'
      : 'Description must be at least 10 characters.';
  }
  if (
    !Number.isFinite(input.budgetMin) ||
    !Number.isFinite(input.budgetMax) ||
    input.budgetMin < 0 ||
    input.budgetMax < input.budgetMin
  ) {
    return isMn
      ? 'Төсвийн доод ба дээд хэмжээ зөв байх ёстой.'
      : 'Budget min and max must be valid with max >= min.';
  }
  if (input.imageUrl && input.imageUrl.trim() && !sanitizeImageUrl(input.imageUrl)) {
    return isMn
      ? 'Зургийн холбоос хүчингүй байна.'
      : 'Provided image URL is invalid.';
  }
  if (input.contactMethod.trim().length < 3) {
    return isMn
      ? 'Холбоо барих аргыг оруулна уу.'
      : 'Please provide a valid contact method.';
  }
  const expTime = parseExpirationTimestamp(input.expiresAt);
  if (Number.isNaN(expTime) || expTime <= Date.now()) {
    return isMn
      ? 'Хүчинтэй хугацаа ирээдүйн огноо байх ёстой.'
      : 'Expiration date must be in the future.';
  }

  return validateNoSensitiveCredentials(
    [input.title, input.description, input.contactMethod],
    language,
  );
}

export function formatMarketplacePrice(
  amount: number,
  currency: MarketplaceCurrency,
): string {
  if (currency === 'USD') {
    return `$${amount.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
  }
  return `${Math.round(amount).toLocaleString('en-US')}₮`;
}

export function parseExpirationTimestamp(expiresAt: string): number {
  const trimmed = expiresAt.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return Date.parse(`${trimmed}T23:59:59.999Z`);
  }
  return Date.parse(trimmed);
}

export function isListingExpired(expiresAt: string): boolean {
  const ts = parseExpirationTimestamp(expiresAt);
  if (Number.isNaN(ts)) return false;
  return ts <= Date.now();
}

export function defaultExpirationDate(days = 14): string {
  const d = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 10);
}
