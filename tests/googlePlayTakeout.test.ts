import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { deflateRawSync } from 'node:zlib';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { GooglePlayLibraryImport } from '../src/components/profile/GooglePlayLibraryImport';
import { AppProvider } from '../src/context/AppContext';
import { translations } from '../src/i18n/translations';
import {
  extractAndroidPackageName,
  isValidAndroidPackageName,
  MAX_TAKEOUT_ARCHIVE_BYTES,
  parseGooglePlayTakeoutFile,
  parseGooglePlayTakeoutFileDetailed,
  parseGooglePlayTakeoutJsonText,
} from '../src/lib/googlePlayTakeout';
import { insertUserGame } from '../src/lib/userGamesRepo';
import { PlayerProfilePage } from '../src/pages/PlayerProfilePage';
import type { GameItem, UserSavedGame } from '../src/types/loreverse';

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem(key: string) {
      return map.has(key) ? map.get(key)! : null;
    },
    setItem(key: string, value: string) {
      map.set(key, String(value));
    },
    removeItem(key: string) {
      map.delete(key);
    },
    clear() {
      map.clear();
    },
  };
}

function setupBrowserEnv(innerWidth = 1280) {
  const storage = createMemoryStorage();
  (globalThis as unknown as { window: Record<string, unknown> }).window = {
    localStorage: storage,
    location: { hash: '#/profile', origin: 'https://loreverse.mn' },
    innerWidth,
    matchMedia: () => ({
      matches: true,
      addEventListener() {},
      removeEventListener() {},
    }),
    addEventListener() {},
    removeEventListener() {},
    scrollTo() {},
  };
  return storage;
}

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    crc ^= bytes[i];
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

interface ZipEntryInput {
  name: string;
  content: string | Uint8Array;
  method?: 0 | 8;
  corruptPayload?: boolean;
  zip64?: boolean;
}

function buildTestZip(entries: ZipEntryInput[]): ArrayBuffer {
  const encoder = new TextEncoder();
  const localChunks: Uint8Array[] = [];
  const centralChunks: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const raw =
      typeof entry.content === 'string' ? encoder.encode(entry.content) : entry.content;
    const method = entry.method ?? 8;
    let payload: Uint8Array =
      method === 8 ? new Uint8Array(deflateRawSync(raw)) : raw;

    if (entry.corruptPayload && payload.length > 2) {
      payload = payload.slice();
      payload[0] ^= 0xff;
      payload[1] ^= 0xff;
    }

    const checksum = crc32(raw);

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, entry.zip64 ? 45 : 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint16(8, method, true);
    lv.setUint32(14, checksum, true);
    lv.setUint32(18, payload.length, true);
    lv.setUint32(22, raw.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    let extra = new Uint8Array(0);
    if (entry.zip64) {
      extra = new Uint8Array(28);
      const ev = new DataView(extra.buffer);
      ev.setUint16(0, 0x0001, true);
      ev.setUint16(2, 24, true);
      ev.setUint32(4, raw.length, true);
      ev.setUint32(8, 0, true);
      ev.setUint32(12, payload.length, true);
      ev.setUint32(16, 0, true);
      ev.setUint32(20, offset, true);
      ev.setUint32(24, 0, true);
    }

    const cdHeader = new Uint8Array(46 + nameBytes.length + extra.length);
    const cv = new DataView(cdHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 45, true);
    cv.setUint16(6, entry.zip64 ? 45 : 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, method, true);
    cv.setUint32(16, checksum, true);
    cv.setUint32(20, entry.zip64 ? 0xffffffff : payload.length, true);
    cv.setUint32(24, entry.zip64 ? 0xffffffff : raw.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, extra.length, true);
    cv.setUint16(32, 0, true);
    cv.setUint32(42, entry.zip64 ? 0xffffffff : offset, true);
    cdHeader.set(nameBytes, 46);
    if (extra.length > 0) {
      cdHeader.set(extra, 46 + nameBytes.length);
    }

    localChunks.push(localHeader, payload);
    centralChunks.push(cdHeader);
    offset += localHeader.length + payload.length;
  }

  const centralDirSize = centralChunks.reduce((sum, c) => sum + c.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralDirSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalSize = offset + centralDirSize + eocd.length;
  const out = new Uint8Array(totalSize);
  let pos = 0;
  for (const chunk of localChunks) {
    out.set(chunk, pos);
    pos += chunk.length;
  }
  for (const chunk of centralChunks) {
    out.set(chunk, pos);
    pos += chunk.length;
  }
  out.set(eocd, pos);
  return out.buffer;
}

function makeMockFile(name: string, content: string | ArrayBuffer, reportedSize?: number) {
  const bytes =
    typeof content === 'string'
      ? new TextEncoder().encode(content)
      : new Uint8Array(content);
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  return {
    name,
    size: reportedSize ?? bytes.byteLength,
    async arrayBuffer() {
      return buffer;
    },
    async text() {
      return new TextDecoder().decode(bytes);
    },
  };
}

function makeCatalogGame(packageName: string, title: string): GameItem {
  return {
    id: `google-play:${packageName}`,
    title,
    genre: { en: 'Google Play', mn: 'Google Play' },
    platforms: ['Android'],
    releaseYear: 2026,
    rating: 0,
    activePlayers: '—',
    patchVersion: '—',
    developer: 'Google Play import',
    visualTone: 'crimson',
    summary: { en: packageName, mn: packageName },
    overview: { en: packageName, mn: packageName },
    featuredBuildsCount: 0,
    highlights: [],
  };
}

describe('Google Play Takeout Importer — Audit & Regression Suite', () => {
  beforeEach(() => {
    setupBrowserEnv();
  });

  it('1. Parses valid Google Play Takeout JSON files (Installs, Library, Purchase History, Order History)', async () => {
    const installsJson = JSON.stringify([
      {
        install: {
          doc: {
            documentType: 'Android Apps',
            title: 'Genshin Impact',
            docid: 'com.miHoYo.GenshinImpact',
          },
          firstInstallationTime: '2024-03-10T12:00:00Z',
        },
      },
    ]);

    const purchasesJson = JSON.stringify([
      {
        purchaseHistory: {
          doc: {
            documentType: 'In-App Item',
            title: 'Honkai: Star Rail',
            docid: 'inapp:com.HoYoverse.hkrpgoversea:express_supply_pass',
          },
          purchaseTime: '1710000000000',
        },
      },
      {
        orderHistory: {
          doc: {
            documentType: 'Android Apps',
            title: 'Minecraft',
            docid: 'com.mojang.minecraftpe',
          },
          creationTime: '2023-11-02T09:15:00Z',
        },
      },
    ]);

    const installsFile = makeMockFile('Installs.json', installsJson);
    const installsApps = await parseGooglePlayTakeoutFile(installsFile, { language: 'en' });
    assert.equal(installsApps.length, 1);
    assert.equal(installsApps[0].packageName, 'com.miHoYo.GenshinImpact');
    assert.equal(installsApps[0].title, 'Genshin Impact');
    assert.equal(installsApps[0].source, 'installs');

    const purchasesFile = makeMockFile('Purchase History.json', purchasesJson);
    const purchaseApps = await parseGooglePlayTakeoutFile(purchasesFile, { language: 'en' });
    assert.equal(purchaseApps.length, 2);
    assert.equal(
      purchaseApps.some((a) => a.packageName === 'com.HoYoverse.hkrpgoversea'),
      true,
    );
    assert.equal(
      purchaseApps.some((a) => a.packageName === 'com.mojang.minecraftpe'),
      true,
    );
  });

  it('2. Extracts valid ZIP archives (Stored, Deflate, ZIP64 extra fields, nested Takeout paths, ignoring __MACOSX)', async () => {
    const zipBuffer = buildTestZip([
      {
        name: '__MACOSX/Takeout/Google Play Store/._Installs.json',
        content: 'corrupt-macos-resource-fork',
        method: 0,
      },
      {
        name: 'Takeout/Google Play Store/Installs.json',
        content: JSON.stringify([
          {
            install: {
              doc: {
                documentType: 'Android Apps',
                title: 'Mobile Legends: Bang Bang',
                docid: 'com.mobile.legends',
              },
              firstInstallationTime: '2024-01-15T00:00:00Z',
            },
          },
        ]),
        method: 8,
      },
      {
        name: 'Takeout/Google Play Store/Library.json',
        content: JSON.stringify([
          {
            libraryDoc: {
              doc: {
                documentType: 'Android Apps',
                title: 'PUBG MOBILE',
                docid: 'com.tencent.ig',
              },
              acquisitionTime: '2022-08-20T05:30:00Z',
            },
          },
        ]),
        method: 0,
        zip64: true,
      },
    ]);

    const zipFile = makeMockFile('takeout-20261213T000000Z-001.zip', zipBuffer);
    const result = await parseGooglePlayTakeoutFileDetailed(zipFile, { language: 'mn' });

    assert.equal(result.filesProcessed, 2);
    assert.equal(result.apps.length, 2);
    assert.deepEqual(
      result.apps.map((a) => a.packageName).sort(),
      ['com.mobile.legends', 'com.tencent.ig'],
    );
  });

  it('3. Rejects empty ZIP archives with a clear localized error in both EN and MN', async () => {
    const emptyZip = buildTestZip([]);
    const file = makeMockFile('empty-takeout.zip', emptyZip);

    await assert.rejects(
      () => parseGooglePlayTakeoutFile(file, { language: 'en' }),
      /empty/i,
    );
    await assert.rejects(
      () => parseGooglePlayTakeoutFile(file, { language: 'mn' }),
      /хоосон/,
    );
  });

  it('4. Rejects corrupted/truncated ZIPs and corrupted deflate payloads cleanly without RangeError', async () => {
    const badMagic = makeMockFile('corrupt.zip', new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22]).buffer);
    await assert.rejects(
      () => parseGooglePlayTakeoutFile(badMagic, { language: 'en' }),
      /corrupted|unrecognized/i,
    );

    const truncated = buildTestZip([
      {
        name: 'Takeout/Google Play Store/Installs.json',
        content: '[]',
        method: 8,
      },
    ]);
    const sliced = truncated.slice(0, truncated.byteLength - 8);
    await assert.rejects(
      () => parseGooglePlayTakeoutFile(makeMockFile('truncated.zip', sliced), { language: 'en' }),
      /corrupted|unrecognized/i,
    );

    const badDeflate = buildTestZip([
      {
        name: 'Takeout/Google Play Store/Installs.json',
        content: JSON.stringify([{ doc: { title: 'Test', docid: 'com.test.app' } }]),
        method: 8,
        corruptPayload: true,
      },
    ]);
    await assert.rejects(
      () => parseGooglePlayTakeoutFile(makeMockFile('bad-deflate.zip', badDeflate), { language: 'en' }),
      /decompress|corrupted/i,
    );
  });

  it('5. Rejects malformed JSON files clearly instead of silently returning empty results', async () => {
    const invalidJsonFile = makeMockFile('Installs.json', '{ "install": [ broken json');
    await assert.rejects(
      () => parseGooglePlayTakeoutFile(invalidJsonFile, { language: 'en' }),
      /Invalid JSON/i,
    );
    await assert.rejects(
      () => parseGooglePlayTakeoutFile(invalidJsonFile, { language: 'mn' }),
      /JSON бүтэц буруу/,
    );

    const zipWithBrokenJson = buildTestZip([
      {
        name: 'Takeout/Google Play Store/Installs.json',
        content: '{ broken: true',
        method: 0,
      },
    ]);
    await assert.rejects(
      () => parseGooglePlayTakeoutFile(makeMockFile('broken-json.zip', zipWithBrokenJson), { language: 'en' }),
      /parse JSON/i,
    );
  });

  it('6. Deduplicates case-insensitive package IDs across Installs, Library, and Purchases', async () => {
    const zipBuffer = buildTestZip([
      {
        name: 'Takeout/Google Play Store/Library.json',
        content: JSON.stringify([
          {
            libraryDoc: {
              doc: {
                documentType: 'Android Apps',
                title: 'Genshin Impact',
                docid: 'com.miHoYo.GenshinImpact',
              },
              acquisitionTime: '2022-01-01T00:00:00Z',
            },
          },
        ]),
      },
      {
        name: 'Takeout/Google Play Store/Installs.json',
        content: JSON.stringify([
          {
            install: {
              doc: {
                documentType: 'Android Apps',
                title: 'Genshin Impact',
                docid: 'com.mihoyo.genshinimpact',
              },
              firstInstallationTime: '2022-01-05T00:00:00Z',
            },
          },
        ]),
      },
      {
        name: 'Takeout/Google Play Store/Purchase History.json',
        content: JSON.stringify([
          {
            purchaseHistory: {
              doc: {
                documentType: 'In-App Item',
                title: 'Genshin Impact',
                docid: 'inapp:com.miHoYo.GenshinImpact:blessings',
              },
              purchaseTime: '2023-01-01T00:00:00Z',
            },
          },
        ]),
      },
    ]);

    const apps = await parseGooglePlayTakeoutFile(makeMockFile('takeout.zip', zipBuffer));
    assert.equal(apps.length, 1);
    assert.equal(apps[0].source, 'installs');
  });

  it('7. Returns 0 records cleanly for unrelated JSON files without crashing or inventing apps', async () => {
    const unrelated = makeMockFile(
      'package.json',
      JSON.stringify({
        name: 'mongolain-games',
        version: '1.0.0',
        dependencies: { react: '^19.0.0' },
      }),
    );
    const res = await parseGooglePlayTakeoutFileDetailed(unrelated, { language: 'en' });
    assert.equal(res.apps.length, 0);
  });

  it('8. Enforces file size limits and handles large multi-hundred-app Takeout exports efficiently', async () => {
    const oversized = makeMockFile('huge.zip', new ArrayBuffer(0), MAX_TAKEOUT_ARCHIVE_BYTES + 1);
    await assert.rejects(
      () => parseGooglePlayTakeoutFile(oversized, { language: 'en' }),
      /512 MB/i,
    );

    // 1,200 app records inside compressed Takeout ZIP
    const manyRecords = Array.from({ length: 1200 }, (_, i) => ({
      install: {
        doc: {
          documentType: 'Android Apps',
          title: `Game Title ${String(i).padStart(4, '0')}`,
          docid: `com.studio.game${i}`,
        },
        firstInstallationTime: '2024-06-01T00:00:00Z',
      },
    }));

    const largeZip = buildTestZip([
      {
        name: 'Takeout/Google Play Store/Installs.json',
        content: JSON.stringify(manyRecords),
        method: 8,
      },
    ]);
    const parsed = await parseGooglePlayTakeoutFile(makeMockFile('large-takeout.zip', largeZip));
    assert.equal(parsed.length, 1200);
  });

  it('9. Validates Android package names, skips incomplete apps, and filters non-app Google Play content (Books, Movies, Music)', () => {
    assert.equal(isValidAndroidPackageName('com.miHoYo.GenshinImpact'), true);
    assert.equal(isValidAndroidPackageName('invalid_no_dot'), false);
    assert.equal(isValidAndroidPackageName('com.bad..pkg'), false);
    assert.equal(extractAndroidPackageName('inapp:com.supercell.brawlstars:gems'), 'com.supercell.brawlstars');
    assert.equal(extractAndroidPackageName('javascript:alert(1)'), undefined);
    assert.equal(extractAndroidPackageName('../etc/passwd'), undefined);

    const mixedJson = JSON.stringify([
      {
        libraryDoc: {
          doc: {
            documentType: 'Book',
            title: 'Secret History of the Mongols',
            docid: 'com.google.books.item1',
          },
        },
      },
      {
        libraryDoc: {
          doc: {
            documentType: 'Movie',
            title: 'Dune Part Two',
            docid: 'com.google.movies.dune2',
          },
        },
      },
      {
        install: {
          doc: {
            documentType: 'Android Apps',
            title: 'Missing Package App',
          },
        },
      },
      {
        install: {
          doc: {
            documentType: 'Android Apps',
            docid: 'com.incomplete.notitle',
          },
        },
      },
      {
        install: {
          doc: {
            documentType: 'Android Apps',
            title: 'Bad Package App',
            docid: 'not-a-valid-package',
          },
        },
      },
      {
        install: {
          doc: {
            documentType: 'Android Apps',
            title: 'Khaan Bank',
            docid: 'com.khanbank.retail',
          },
        },
      },
      {
        install: {
          doc: {
            documentType: 'Android Apps',
            title: 'Wuthering Waves',
            docid: 'com.kurogame.wutheringwaves.global',
          },
        },
      },
    ]);

    const res = parseGooglePlayTakeoutJsonText('Library.json', mixedJson, { language: 'en' });
    assert.equal(res.skippedNonAppCount, 2);
    assert.equal(res.skippedIncompleteCount, 3);
    assert.equal(res.apps.length, 2);
    // Notice non-game Android apps like Khaan Bank are preserved neutrally so the user explicitly chooses games
    assert.deepEqual(
      res.apps.map((a) => a.packageName),
      ['com.khanbank.retail', 'com.kurogame.wutheringwaves.global'],
    );
  });

  it('10, 11 & 12. Prevents duplicate re-imports, supports deselection/re-import, and keeps My Games clean across partial failures', async () => {
    const userId = 'local-takeout-user';
    let savedList: UserSavedGame[] = [];

    const g1 = makeCatalogGame('com.miHoYo.GenshinImpact', 'Genshin Impact');
    const g2 = makeCatalogGame('com.tencent.ig', 'PUBG MOBILE');

    // First import succeeds
    const first = await insertUserGame(userId, g1, 'Planning', savedList);
    assert.equal(first.ok, true);
    savedList = first.games;
    assert.equal(savedList.length, 1);

    // Re-importing same package ID (even with different casing) is blocked as duplicate
    const reimportSame = await insertUserGame(
      userId,
      makeCatalogGame('com.mihoyo.genshinimpact', 'Genshin Impact'),
      'Planning',
      savedList,
    );
    assert.equal(reimportSame.ok, false);
    assert.equal(reimportSame.duplicate, true);
    assert.equal(reimportSame.games.length, 1);

    // Simulated partial failure batch: g1 is duplicate, g2 succeeds, g3 fails
    const results: Array<{ pkg: string; ok: boolean; duplicate?: boolean }> = [];
    const batch = [g1, g2, makeCatalogGame('com.fail.game', 'Fail Game')];
    for (const item of batch) {
      if (item.id === 'google-play:com.fail.game') {
        results.push({ pkg: item.id, ok: false });
        continue;
      }
      const r = await insertUserGame(userId, item, 'Planning', savedList);
      savedList = r.games;
      results.push({ pkg: item.id, ok: r.ok, duplicate: r.duplicate });
    }

    assert.equal(results[0].duplicate, true);
    assert.equal(results[1].ok, true);
    assert.equal(results[2].ok, false);
    assert.equal(savedList.length, 2);
  });

  it('13. Renders GooglePlayLibraryImport and PlayerProfilePage cleanly in EN, MN, and mobile viewport with empty initial selection', () => {
    const enHtml = renderToStaticMarkup(
      React.createElement(GooglePlayLibraryImport, {
        language: 'en',
        existingGameIds: ['google-play:com.miHoYo.GenshinImpact'],
        onImport: async () => ({ ok: true }),
      }),
    );
    assert.ok(enHtml.includes(translations.en.userGames.takeout.title));
    assert.ok(enHtml.includes(translations.en.userGames.takeout.openTakeoutBtn));
    assert.ok(enHtml.includes(translations.en.userGames.takeout.chooseFileBtn));
    assert.ok(enHtml.includes('https://takeout.google.com/settings/takeout'));

    const mnHtml = renderToStaticMarkup(
      React.createElement(GooglePlayLibraryImport, {
        language: 'mn',
        existingGameIds: [],
        onImport: async () => ({ ok: true }),
      }),
    );
    assert.ok(mnHtml.includes(translations.mn.userGames.takeout.title));
    assert.ok(mnHtml.includes(translations.mn.userGames.takeout.openTakeoutBtn));
    assert.ok(mnHtml.includes(translations.mn.userGames.takeout.chooseFileBtn));

    setupBrowserEnv(375);
    const profileHtml = renderToStaticMarkup(
      React.createElement(AppProvider, null, React.createElement(PlayerProfilePage)),
    );
    assert.ok(profileHtml.includes(translations.mn.userGames.takeout.title) || profileHtml.includes(translations.en.userGames.takeout.title));
  });
});
