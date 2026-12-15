import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  SUPPORTED_LOCALES,
  LOCALE_PATHS,
  getHomepageContent,
  validateContentDocument,
  resolvePictureSources,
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

  const editedStats = structuredClone(raw);
  for (const locale of SUPPORTED_LOCALES) editedStats[locale].stats.items[0].value = '1650';
  assert.doesNotThrow(() => validateContentDocument(editedStats));

  const zeroStats = structuredClone(raw);
  zeroStats.ru.stats.items[0].value = '0';
  assert.throws(() => validateContentDocument(zeroStats), /positive numeric stats/);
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

test('calculator tariffs: every route is priced, and a locale that drifts or lacks a route is rejected', () => {
  const raw = JSON.parse(readFileSync(new URL('../src/content/homepage.json', import.meta.url), 'utf8'));
  for (const locale of SUPPORTED_LOCALES) {
    const { tariffs, modes } = getHomepageContent(locale).calculator;
    for (const route of raw[locale].routes.items) {
      for (const mode of Object.keys(tariffs.rates[route.id])) assert.ok(modes[mode], `${locale}/${route.id}/${mode} has a label`);
    }
  }

  const drifted = structuredClone(raw);
  drifted.en.calculator.tariffs.rates['tr-kz'].auto.perKg = [9, 10];
  assert.throws(() => validateContentDocument(drifted), /identical in every locale/);

  const unpriced = structuredClone(raw);
  for (const locale of SUPPORTED_LOCALES) delete unpriced[locale].calculator.tariffs.rates['tr-kg'];
  assert.throws(() => validateContentDocument(unpriced), /no tariffs for route "tr-kg"/);

  const inverted = structuredClone(raw);
  for (const locale of SUPPORTED_LOCALES) inverted[locale].calculator.tariffs.rates['tr-kz'].air.days = [9, 3];
  assert.throws(() => validateContentDocument(inverted), /invalid tariff/);
});

test('resolvePictureSources preserves AVIF/WebP for bare asset names and falls back cleanly for CMS-uploaded image paths', () => {
  assert.deepEqual(resolvePictureSources('segment-ecommerce'), {
    isBareName: true,
    avif: '/images/segment-ecommerce.avif',
    webp: '/images/segment-ecommerce.webp',
    src: '/images/segment-ecommerce.webp',
  });

  assert.deepEqual(resolvePictureSources('/images/new-warehouse.jpg'), {
    isBareName: false,
    avif: null,
    webp: null,
    src: '/images/new-warehouse.jpg',
  });

  assert.deepEqual(resolvePictureSources('custom-photo.png'), {
    isBareName: false,
    avif: null,
    webp: null,
    src: '/images/custom-photo.png',
  });
});
