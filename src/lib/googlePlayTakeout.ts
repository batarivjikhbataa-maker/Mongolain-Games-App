import type {
  GooglePlayTakeoutApp,
  GooglePlayTakeoutParseResult,
  GooglePlayTakeoutSource,
  Language,
} from '../types/loreverse';

export const MAX_TAKEOUT_ARCHIVE_BYTES = 512 * 1024 * 1024; // 512 MB
export const MAX_TAKEOUT_COMPRESSED_ENTRY_BYTES = 64 * 1024 * 1024; // 64 MB
export const MAX_TAKEOUT_JSON_BYTES = 128 * 1024 * 1024; // 128 MB
export const MAX_TAKEOUT_TOTAL_UNCOMPRESSED_BYTES = 256 * 1024 * 1024; // 256 MB
export const MAX_TAKEOUT_ZIP_ENTRIES = 20_000;
const MAX_JSON_TRAVERSAL_DEPTH = 32;
const MAX_TITLE_LENGTH = 160;

const ANDROID_PACKAGE_REGEX = /^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z0-9_]+)+$/;

const NON_APP_DOCUMENT_KEYWORDS = [
  'book',
  'ebook',
  'audiobook',
  'movie',
  'film',
  'tv',
  'episode',
  'season',
  'series',
  'music',
  'album',
  'song',
  'track',
  'magazine',
  'newsstand',
  'device',
  'hardware',
  'gift card',
  'voucher',
  'comic',
];

const APP_DOCUMENT_KEYWORDS = [
  'android app',
  'android apps',
  'app',
  'apps',
  'game',
  'games',
  'in-app',
  'inapp',
  'subscription',
  'subs',
];

const SOURCE_PRIORITY: Record<GooglePlayTakeoutSource, number> = {
  installs: 3,
  purchases: 2,
  library: 1,
};

export interface TakeoutParseOptions {
  language?: Language;
  onProgress?: (info: { phase: 'reading' | 'extracting' | 'parsing'; percent: number }) => void;
}

interface TakeoutTextEntry {
  name: string;
  text: string;
}

function msg(language: Language, en: string, mn: string): string {
  return language === 'mn' ? mn : en;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function sanitizeText(value: string): string {
  return value
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractText(value: unknown, depth = 0): string | undefined {
  if (depth > 8) return undefined;
  if (typeof value === 'string') {
    const cleaned = sanitizeText(value);
    return cleaned.length > 0 ? cleaned : undefined;
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value);
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = extractText(item, depth + 1);
      if (found) return found;
    }
    return undefined;
  }
  if (isPlainObject(value)) {
    for (const key of ['text', 'value', 'title', 'name', 'localizedText', 'displayName']) {
      if (Object.prototype.hasOwnProperty.call(value, key)) {
        const found = extractText(value[key], depth + 1);
        if (found) return found;
      }
    }
  }
  return undefined;
}

export function isValidAndroidPackageName(candidate: string): boolean {
  if (typeof candidate !== 'string') return false;
  const trimmed = candidate.trim();
  if (trimmed.length < 3 || trimmed.length > 255) return false;
  return ANDROID_PACKAGE_REGEX.test(trimmed);
}

export function extractAndroidPackageName(rawValue: unknown): string | undefined {
  const raw = extractText(rawValue);
  if (!raw) return undefined;

  // Reject HTML/URI/path injections immediately
  if (/[<>\s/\\?#]/.test(raw)) return undefined;

  // Google Play docids may appear as:
  // - com.miHoYo.GenshinImpact
  // - com.miHoYo.GenshinImpact:sku
  // - inapp:com.miHoYo.GenshinImpact:welkin_moon
  // - subs:com.supercell.clashofclans:gold_pass
  const segments = raw
    .split(':')
    .map((part) => part.trim())
    .filter(Boolean);

  for (const segment of segments) {
    if (isValidAndroidPackageName(segment)) {
      return segment;
    }
  }
  return undefined;
}

function parseIsoTimestamp(raw: unknown): string | undefined {
  if (typeof raw !== 'string' && typeof raw !== 'number') return undefined;
  const trimmed = typeof raw === 'number' ? raw : raw.trim();
  if (trimmed === '') return undefined;

  let ms: number;
  if (typeof trimmed === 'number' || /^\d{10,13}$/.test(String(trimmed))) {
    const num = Number(trimmed);
    if (!Number.isFinite(num) || num <= 0) return undefined;
    ms = String(Math.trunc(num)).length <= 10 ? num * 1000 : num;
  } else {
    ms = Date.parse(String(trimmed));
  }

  if (!Number.isFinite(ms)) return undefined;
  const parsed = new Date(ms);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString();
}

function classifyDocumentType(docType: string | undefined): 'app' | 'non-app' | 'unknown' {
  if (!docType) return 'unknown';
  const normalized = docType.trim().toLowerCase();
  if (!normalized) return 'unknown';

  if (APP_DOCUMENT_KEYWORDS.some((kw) => normalized.includes(kw))) {
    return 'app';
  }
  if (NON_APP_DOCUMENT_KEYWORDS.some((kw) => normalized.includes(kw))) {
    return 'non-app';
  }
  return 'unknown';
}

function inferSourceFromFilename(filename: string): GooglePlayTakeoutSource | null {
  const lower = filename.toLowerCase();
  if (lower.includes('install')) return 'installs';
  if (lower.includes('librar')) return 'library';
  if (lower.includes('purchase') || lower.includes('order')) return 'purchases';
  return null;
}

function inferSourceFromContext(
  filenameSource: GooglePlayTakeoutSource | null,
  wrapperKey: string | null,
  record: Record<string, unknown>,
): GooglePlayTakeoutSource {
  if (filenameSource) return filenameSource;
  if (wrapperKey) {
    const keyLower = wrapperKey.toLowerCase();
    if (keyLower.includes('install')) return 'installs';
    if (keyLower.includes('librar')) return 'library';
    if (keyLower.includes('purchase') || keyLower.includes('order')) return 'purchases';
  }
  if (record.firstInstallationTime || record.lastUpdateTime) return 'installs';
  if (record.purchaseTime || record.creationTime || record.invoicePrice) return 'purchases';
  return 'library';
}

interface CollectedRecordCandidate {
  record: Record<string, unknown>;
  doc: Record<string, unknown>;
  wrapperKey: string | null;
}

function collectTakeoutRecordCandidates(
  node: unknown,
  out: CollectedRecordCandidate[] = [],
  wrapperKey: string | null = null,
  depth = 0,
): CollectedRecordCandidate[] {
  if (depth > MAX_JSON_TRAVERSAL_DEPTH || node === null || node === undefined) {
    return out;
  }

  if (Array.isArray(node)) {
    for (const item of node) {
      collectTakeoutRecordCandidates(item, out, wrapperKey, depth + 1);
    }
    return out;
  }

  if (!isPlainObject(node)) return out;

  const hasDocObject = isPlainObject(node.doc);
  const hasFlatAppFields =
    !hasDocObject &&
    (Object.prototype.hasOwnProperty.call(node, 'docid') ||
      Object.prototype.hasOwnProperty.call(node, 'documentId') ||
      Object.prototype.hasOwnProperty.call(node, 'packageName') ||
      Object.prototype.hasOwnProperty.call(node, 'package_name'));

  if (hasDocObject) {
    out.push({
      record: node,
      doc: node.doc as Record<string, unknown>,
      wrapperKey,
    });
  } else if (hasFlatAppFields) {
    out.push({
      record: node,
      doc: node,
      wrapperKey,
    });
  }

  for (const [key, value] of Object.entries(node)) {
    if (key === 'doc') continue;
    if (value && typeof value === 'object') {
      collectTakeoutRecordCandidates(value, out, key, depth + 1);
    }
  }

  return out;
}

export function parseGooglePlayTakeoutJsonText(
  filename: string,
  jsonText: string,
  options: { strictJson?: boolean; language?: Language } = {},
): {
  apps: GooglePlayTakeoutApp[];
  skippedNonAppCount: number;
  skippedIncompleteCount: number;
} {
  const language = options.language ?? 'en';
  const filenameSource = inferSourceFromFilename(filename);

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    if (options.strictJson) {
      throw new Error(
        msg(
          language,
          `Invalid JSON format in "${filename}". Please upload a valid Google Takeout JSON or ZIP file.`,
          `"${filename}" файлын JSON бүтэц буруу байна. Зөв Google Takeout JSON эсвэл ZIP файл сонгоно уу.`,
        ),
      );
    }
    throw new Error(
      msg(
        language,
        `Could not parse JSON entry "${filename}".`,
        `"${filename}" JSON файлыг уншиж чадсангүй.`,
      ),
    );
  }

  const candidates = collectTakeoutRecordCandidates(parsed);
  const apps: GooglePlayTakeoutApp[] = [];
  let skippedNonAppCount = 0;
  let skippedIncompleteCount = 0;

  for (const candidate of candidates) {
    const { record, doc, wrapperKey } = candidate;
    const docType = extractText(
      doc.documentType ?? doc.docType ?? doc.type ?? doc.category ?? record.documentType,
    );

    const docClass = classifyDocumentType(docType);
    if (docClass === 'non-app') {
      skippedNonAppCount += 1;
      continue;
    }

    const packageName = extractAndroidPackageName(
      doc.docid ??
        doc.documentId ??
        doc.packageName ??
        doc.package_name ??
        record.docid ??
        record.documentId ??
        record.packageName ??
        record.package_name,
    );

    const rawTitle = extractText(doc.title ?? doc.displayName ?? doc.name ?? record.title);
    const title = rawTitle ? rawTitle.slice(0, MAX_TITLE_LENGTH) : undefined;

    if (!packageName || !title) {
      skippedIncompleteCount += 1;
      continue;
    }

    const acquiredAt = parseIsoTimestamp(
      record.firstInstallationTime ??
        record.acquisitionTime ??
        record.purchaseTime ??
        record.creationTime ??
        record.lastUpdateTime,
    );

    apps.push({
      packageName,
      title,
      source: inferSourceFromContext(filenameSource, wrapperKey, record),
      acquiredAt,
      documentType: docType,
    });
  }

  return {
    apps,
    skippedNonAppCount,
    skippedIncompleteCount,
  };
}

function readUint64AsSafeNumber(view: DataView, offset: number, language: Language): number {
  const low = view.getUint32(offset, true);
  const high = view.getUint32(offset + 4, true);
  const value = high * 4294967296 + low;
  if (!Number.isSafeInteger(value)) {
    throw new Error(
      msg(
        language,
        'ZIP64 offset or size exceeds safe browser limits.',
        'ZIP64 файлын хэмжээ браузерын зөвшөөрөгдөх хязгаараас хэтэрсэн байна.',
      ),
    );
  }
  return value;
}

function findEocdOffset(view: DataView, language: Language): number {
  if (view.byteLength < 22) {
    throw new Error(
      msg(
        language,
        'ZIP archive is empty or truncated.',
        'ZIP архив хоосон эсвэл гэмтсэн байна.',
      ),
    );
  }

  const minOffset = Math.max(0, view.byteLength - 65557);
  for (let offset = view.byteLength - 22; offset >= minOffset; offset -= 1) {
    if (view.getUint32(offset, true) === 0x06054b50) {
      const commentLength = view.getUint16(offset + 20, true);
      if (offset + 22 + commentLength === view.byteLength) {
        return offset;
      }
    }
  }

  throw new Error(
    msg(
      language,
      'Unrecognized or corrupted ZIP archive structure.',
      'ZIP архивын бүтэц танигдсангүй эсвэл файл эвдэрсэн байна.',
    ),
  );
}

function parseZip64ExtraField(
  view: DataView,
  extraStart: number,
  extraLength: number,
  needUncompressed: boolean,
  needCompressed: boolean,
  needLocalOffset: boolean,
  language: Language,
): { uncompressedSize?: number; compressedSize?: number; localHeaderOffset?: number } {
  const result: { uncompressedSize?: number; compressedSize?: number; localHeaderOffset?: number } = {};
  let cursor = extraStart;
  const extraEnd = extraStart + extraLength;

  while (cursor + 4 <= extraEnd && cursor + 4 <= view.byteLength) {
    const headerId = view.getUint16(cursor, true);
    const dataSize = view.getUint16(cursor + 2, true);
    const dataStart = cursor + 4;
    const dataEnd = dataStart + dataSize;
    if (dataEnd > extraEnd || dataEnd > view.byteLength) break;

    if (headerId === 0x0001) {
      let fieldCursor = dataStart;
      if (needUncompressed && fieldCursor + 8 <= dataEnd) {
        result.uncompressedSize = readUint64AsSafeNumber(view, fieldCursor, language);
        fieldCursor += 8;
      }
      if (needCompressed && fieldCursor + 8 <= dataEnd) {
        result.compressedSize = readUint64AsSafeNumber(view, fieldCursor, language);
        fieldCursor += 8;
      }
      if (needLocalOffset && fieldCursor + 8 <= dataEnd) {
        result.localHeaderOffset = readUint64AsSafeNumber(view, fieldCursor, language);
      }
      break;
    }

    cursor = dataEnd;
  }

  return result;
}

async function inflateDeflateRaw(compressed: Uint8Array, language: Language): Promise<Uint8Array> {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error(
      msg(
        language,
        'This browser does not support ZIP decompression. Extract the ZIP and upload the JSON files directly.',
        'Энэ браузер ZIP задлах боломжгүй байна. ZIP-ээ задлаад JSON файлуудыг сонгоно уу.',
      ),
    );
  }

  try {
    const copy = new Uint8Array(compressed.byteLength);
    copy.set(compressed);
    const stream = new Blob([copy]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    const buffer = await new Response(stream).arrayBuffer();
    return new Uint8Array(buffer);
  } catch {
    throw new Error(
      msg(
        language,
        'Could not decompress an entry inside the ZIP archive. The archive may be corrupted.',
        'ZIP архив доторх файлыг задлах боломжгүй байна. Архив эвдэрсэн байж болзошгүй.',
      ),
    );
  }
}

function isTargetPlayStoreJsonPath(entryPath: string): boolean {
  const normalized = entryPath.replace(/\\/g, '/').trim();
  if (!normalized || normalized.endsWith('/')) return false;
  if (/(^|\/)__MACOSX\//i.test(normalized)) return false;
  if (normalized.split('/').includes('..')) return false;
  if (!/\.json$/i.test(normalized)) return false;
  return /(install|librar|purchase|order)/i.test(normalized);
}

export async function extractTakeoutEntriesFromZip(
  buffer: ArrayBuffer,
  options: TakeoutParseOptions = {},
): Promise<{ entries: TakeoutTextEntry[]; warnings: string[] }> {
  const language = options.language ?? 'en';
  if (buffer.byteLength > MAX_TAKEOUT_ARCHIVE_BYTES) {
    throw new Error(
      msg(
        language,
        'ZIP file is too large (please choose a file smaller than 512 MB).',
        'ZIP файл хэт том байна (512 MB-аас бага файл сонгоно уу).',
      ),
    );
  }

  const view = new DataView(buffer);
  const decoder = new TextDecoder('utf-8', { fatal: false });
  const eocdOffset = findEocdOffset(view, language);

  let totalEntries = view.getUint16(eocdOffset + 10, true);
  let centralDirSize = view.getUint32(eocdOffset + 12, true);
  let centralDirOffset = view.getUint32(eocdOffset + 16, true);

  // Check for ZIP64 End of Central Directory Locator immediately preceding EOCD
  if (
    (totalEntries === 0xffff || centralDirOffset === 0xffffffff || centralDirSize === 0xffffffff) &&
    eocdOffset >= 20
  ) {
    const locatorOffset = eocdOffset - 20;
    if (view.getUint32(locatorOffset, true) === 0x07064b50) {
      const zip64EocdOffset = readUint64AsSafeNumber(view, locatorOffset + 8, language);
      if (
        zip64EocdOffset + 56 <= view.byteLength &&
        view.getUint32(zip64EocdOffset, true) === 0x06064b50
      ) {
        totalEntries = readUint64AsSafeNumber(view, zip64EocdOffset + 32, language);
        centralDirSize = readUint64AsSafeNumber(view, zip64EocdOffset + 40, language);
        centralDirOffset = readUint64AsSafeNumber(view, zip64EocdOffset + 48, language);
      }
    }
  }

  if (totalEntries === 0) {
    throw new Error(
      msg(
        language,
        'The ZIP archive is empty (contains 0 files).',
        'ZIP архив хоосон байна (дотор нь файл алга).',
      ),
    );
  }

  if (totalEntries > MAX_TAKEOUT_ZIP_ENTRIES) {
    throw new Error(
      msg(
        language,
        'ZIP archive contains too many entries.',
        'ZIP архивт хэт олон файл байна.',
      ),
    );
  }

  if (centralDirOffset < 0 || centralDirOffset >= view.byteLength) {
    throw new Error(
      msg(
        language,
        'Corrupted ZIP central directory offset.',
        'ZIP архивын дотоод бүртгэл эвдэрсэн байна.',
      ),
    );
  }

  const entries: TakeoutTextEntry[] = [];
  const warnings: string[] = [];
  let cursor = centralDirOffset;
  let totalUncompressedBytes = 0;

  for (let i = 0; i < totalEntries; i += 1) {
    if (cursor + 46 > view.byteLength) {
      throw new Error(
        msg(
          language,
          'ZIP archive is truncated or corrupted.',
          'ZIP архив дутуу эсвэл эвдэрсэн байна.',
        ),
      );
    }

    if (view.getUint32(cursor, true) !== 0x02014b50) {
      throw new Error(
        msg(
          language,
          'Corrupted ZIP central directory header.',
          'ZIP архивын толгой мэдээлэл эвдэрсэн байна.',
        ),
      );
    }

    const compressionMethod = view.getUint16(cursor + 10, true);
    let compressedSize = view.getUint32(cursor + 20, true);
    let uncompressedSize = view.getUint32(cursor + 24, true);
    const nameLength = view.getUint16(cursor + 28, true);
    const extraLength = view.getUint16(cursor + 30, true);
    const commentLength = view.getUint16(cursor + 32, true);
    let localHeaderOffset = view.getUint32(cursor + 42, true);

    const variableStart = cursor + 46;
    const nextCursor = variableStart + nameLength + extraLength + commentLength;
    if (nextCursor > view.byteLength) {
      throw new Error(
        msg(
          language,
          'ZIP archive entry extends past end of file.',
          'ZIP архивын файлын бүтэц гэмтсэн байна.',
        ),
      );
    }

    const entryName = decoder.decode(new Uint8Array(buffer, variableStart, nameLength));

    if (
      compressedSize === 0xffffffff ||
      uncompressedSize === 0xffffffff ||
      localHeaderOffset === 0xffffffff
    ) {
      const zip64Fields = parseZip64ExtraField(
        view,
        variableStart + nameLength,
        extraLength,
        uncompressedSize === 0xffffffff,
        compressedSize === 0xffffffff,
        localHeaderOffset === 0xffffffff,
        language,
      );
      if (zip64Fields.uncompressedSize !== undefined) {
        uncompressedSize = zip64Fields.uncompressedSize;
      }
      if (zip64Fields.compressedSize !== undefined) {
        compressedSize = zip64Fields.compressedSize;
      }
      if (zip64Fields.localHeaderOffset !== undefined) {
        localHeaderOffset = zip64Fields.localHeaderOffset;
      }
    }

    cursor = nextCursor;

    if (!isTargetPlayStoreJsonPath(entryName)) {
      continue;
    }

    if (localHeaderOffset < 0 || localHeaderOffset + 30 > view.byteLength) {
      warnings.push(
        msg(
          language,
          `Skipped corrupted entry "${entryName}".`,
          `Гэмтсэн "${entryName}" файлыг алгасав.`,
        ),
      );
      continue;
    }

    if (view.getUint32(localHeaderOffset, true) !== 0x04034b50) {
      warnings.push(
        msg(
          language,
          `Skipped invalid ZIP entry "${entryName}".`,
          `Буруу ZIP хэсэг "${entryName}"-г алгасав.`,
        ),
      );
      continue;
    }

    const localNameLength = view.getUint16(localHeaderOffset + 26, true);
    const localExtraLength = view.getUint16(localHeaderOffset + 28, true);
    const dataOffset = localHeaderOffset + 30 + localNameLength + localExtraLength;

    if (
      compressedSize > MAX_TAKEOUT_COMPRESSED_ENTRY_BYTES ||
      dataOffset < 0 ||
      dataOffset + compressedSize > view.byteLength
    ) {
      warnings.push(
        msg(
          language,
          `Skipped oversized or truncated entry "${entryName}".`,
          `Хэт том эсвэл дутуу "${entryName}" файлыг алгасав.`,
        ),
      );
      continue;
    }

    const rawSlice = new Uint8Array(buffer, dataOffset, compressedSize);
    let uncompressed: Uint8Array;

    if (compressionMethod === 0) {
      uncompressed = rawSlice.slice();
    } else if (compressionMethod === 8) {
      uncompressed = await inflateDeflateRaw(rawSlice, language);
    } else {
      warnings.push(
        msg(
          language,
          `Unsupported compression method for "${entryName}".`,
          `"${entryName}" файлын шахалтын төрөл дэмжигдээгүй байна.`,
        ),
      );
      continue;
    }

    if (uncompressed.byteLength > MAX_TAKEOUT_JSON_BYTES) {
      throw new Error(
        msg(
          language,
          'Takeout JSON file is too large (choose an export smaller than 128 MB per file).',
          'Takeout JSON файл хэт том байна (128 MB-аас бага хэсгийг сонгоно уу).',
        ),
      );
    }

    totalUncompressedBytes += uncompressed.byteLength;
    if (totalUncompressedBytes > MAX_TAKEOUT_TOTAL_UNCOMPRESSED_BYTES) {
      throw new Error(
        msg(
          language,
          'Total extracted JSON size exceeds the safe 256 MB browser limit.',
          'Задарсан JSON файлуудын нийт хэмжээ аюулгүй 256 MB хязгаараас хэтэрлээ.',
        ),
      );
    }

    entries.push({
      name: entryName,
      text: decoder.decode(uncompressed),
    });

    options.onProgress?.({
      phase: 'extracting',
      percent: Math.min(80, 20 + Math.round(((i + 1) / totalEntries) * 60)),
    });
  }

  return { entries, warnings };
}

export async function parseGooglePlayTakeoutFileDetailed(
  file: Pick<File, 'name' | 'size' | 'arrayBuffer' | 'text'>,
  options: TakeoutParseOptions = {},
): Promise<GooglePlayTakeoutParseResult> {
  const language = options.language ?? 'en';

  if (file.size === 0) {
    throw new Error(
      msg(
        language,
        'The selected file is empty.',
        'Сонгосон файл хоосон байна.',
      ),
    );
  }

  if (file.size > MAX_TAKEOUT_ARCHIVE_BYTES) {
    throw new Error(
      msg(
        language,
        'File is too large (please choose a file smaller than 512 MB).',
        'Файл хэт том байна (512 MB-аас бага файл сонгоно уу).',
      ),
    );
  }

  options.onProgress?.({ phase: 'reading', percent: 15 });

  const isZip = file.name.toLowerCase().endsWith('.zip');
  let textEntries: TakeoutTextEntry[];
  const warnings: string[] = [];

  if (isZip) {
    const buffer = await file.arrayBuffer();
    const extracted = await extractTakeoutEntriesFromZip(buffer, options);
    textEntries = extracted.entries;
    warnings.push(...extracted.warnings);
  } else {
    if (file.size > MAX_TAKEOUT_JSON_BYTES) {
      throw new Error(
        msg(
          language,
          'JSON file is too large (please choose a file smaller than 128 MB).',
          'JSON файл хэт том байна (128 MB-аас бага файл сонгоно уу).',
        ),
      );
    }
    textEntries = [{ name: file.name, text: await file.text() }];
  }

  options.onProgress?.({ phase: 'parsing', percent: 85 });

  const deduped = new Map<string, GooglePlayTakeoutApp>();
  let filesProcessed = 0;
  let skippedNonAppCount = 0;
  let skippedIncompleteCount = 0;
  let firstJsonError: Error | null = null;

  for (const entry of textEntries) {
    try {
      const parsedEntry = parseGooglePlayTakeoutJsonText(entry.name, entry.text, {
        strictJson: !isZip,
        language,
      });
      filesProcessed += 1;
      skippedNonAppCount += parsedEntry.skippedNonAppCount;
      skippedIncompleteCount += parsedEntry.skippedIncompleteCount;

      for (const app of parsedEntry.apps) {
        const key = app.packageName.toLowerCase();
        const existing = deduped.get(key);
        if (!existing) {
          deduped.set(key, app);
          continue;
        }

        const preferCurrentSource =
          SOURCE_PRIORITY[app.source] > SOURCE_PRIORITY[existing.source];

        deduped.set(key, {
          packageName: existing.packageName,
          title: existing.title || app.title,
          source: preferCurrentSource ? app.source : existing.source,
          acquiredAt: existing.acquiredAt ?? app.acquiredAt,
          documentType: existing.documentType ?? app.documentType,
        });
      }
    } catch (err) {
      const errorObj =
        err instanceof Error
          ? err
          : new Error(msg(language, 'Invalid JSON file.', 'JSON файл буруу байна.'));
      if (!isZip) {
        throw errorObj;
      }
      if (!firstJsonError) firstJsonError = errorObj;
      warnings.push(errorObj.message);
    }
  }

  if (isZip && filesProcessed === 0 && firstJsonError && deduped.size === 0) {
    throw firstJsonError;
  }

  options.onProgress?.({ phase: 'parsing', percent: 100 });

  const apps = [...deduped.values()].sort((a, b) => a.title.localeCompare(b.title));

  return {
    apps,
    filesProcessed,
    skippedNonAppCount,
    skippedIncompleteCount,
    warnings,
  };
}

export async function parseGooglePlayTakeoutFile(
  file: Pick<File, 'name' | 'size' | 'arrayBuffer' | 'text'>,
  options: TakeoutParseOptions = {},
): Promise<GooglePlayTakeoutApp[]> {
  const result = await parseGooglePlayTakeoutFileDetailed(file, options);
  return result.apps;
}
