import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  SUPPORTED_LOCALES,
  LOCALE_PATHS,
  getHomepageContent,
  validateContentDocument,
} from '../src/lib/content.ts';

test('supports all four required locales and maps paths cleanly', () => {
  assert.deepEqual(SUPPORTED_LOCALES, ['ru', 'tr', 'kk', 'en']);
  assert.deepEqual(LOCALE_PATHS, {
    ru: '/',
    tr: '/tr/',
    kk: '/kk/',
    en: '/en/',
  });
});

test('validateContentDocument accepts valid 4-locale single-file JSON and rejects missing locale or forbidden reference markers', () => {
  const raw = JSON.parse(readFileSync(new URL('../src/content/homepage.json', import.meta.url), 'utf8'));
  assert.doesNotThrow(() => validateContentDocument(raw));

  const missingTr = structuredClone(raw);
  delete missingTr.tr;
  assert.throws(() => validateContentDocument(missingTr), /tr/);

  const leakedBrand = structuredClone(raw);
  leakedBrand.tr.mission.missionText += ' UTİKAD üyesi.';
  assert.throws(() => validateContentDocument(leakedBrand), /reference marker/i);
});

test('getHomepageContent returns localized data, alternates, 5 routes, 6 values, and real stats', () => {
  for (const locale of SUPPORTED_LOCALES) {
    const page = getHomepageContent(locale);
    assert.equal(page.locale, locale);
    assert.equal(page.path, LOCALE_PATHS[locale]);
    assert.equal(page.alternates.length, 4);
    assert.equal(page.routes.items.length, 5);
    assert.ok(page.hero.rotatingWords.length >= 3);
    assert.ok(page.routes.filters.all && page.routes.filters.tr && page.routes.filters.cn);
    assert.ok(page.routes.items.every((r) => (r.originCode === 'tr' || r.originCode === 'cn') && r.detail.length > 10));
    assert.equal(page.values.items.length, 6);
    assert.deepEqual(
      page.stats.items.map((s) => s.value),
      ['1500', '3000', '20', '39']
    );
  }
});
