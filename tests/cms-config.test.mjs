import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import yaml from 'yaml';

const CONFIG_URL = new URL('../public/admin/config.yml', import.meta.url);
const ADMIN_HTML_URL = new URL('../public/admin/index.html', import.meta.url);
const CONTENT_URL = new URL('../src/content/homepage.json', import.meta.url);
const HEADERS_URL = new URL('../public/_headers', import.meta.url);

function loadConfig() {
  return yaml.parse(readFileSync(CONFIG_URL, 'utf8'));
}

function findField(fields, name) {
  return (fields || []).find((f) => f.name === name);
}

// Verify every key in the JSON node exists in the Decap field schema and vice versa.
function assertSchemaMatchesData(fields, data, path = 'root') {
  assert.ok(Array.isArray(fields), `${path}: expected fields array in Decap schema`);
  const dataKeys = Object.keys(data).sort();
  const schemaKeys = fields.map((f) => f.name).sort();
  assert.deepEqual(schemaKeys, dataKeys, `${path}: Decap schema keys must match homepage.json keys`);

  for (const field of fields) {
    const childPath = `${path}.${field.name}`;
    const value = data[field.name];

    if (field.widget === 'object') {
      assert.equal(typeof value, 'object', `${childPath}: expected object in data`);
      assert.ok(!Array.isArray(value) && value !== null, `${childPath}: expected plain object`);
      assert.equal(field.i18n, true, `${childPath}: parent object widget must use i18n: true`);
      assertSchemaMatchesData(field.fields, value, childPath);
    } else if (field.widget === 'list') {
      assert.ok(Array.isArray(value), `${childPath}: expected array in data`);
      assert.ok(value.length > 0, `${childPath}: sample data array must be non-empty`);
      if (field.i18n !== undefined) {
        assert.equal(typeof field.i18n, 'boolean', `${childPath}: Decap list widget i18n must be boolean`);
      }
      if (field.fields) {
        for (let i = 0; i < value.length; i++) {
          assertSchemaMatchesData(field.fields, value[i], `${childPath}[${i}]`);
        }
      } else if (field.field) {
        for (let i = 0; i < value.length; i++) {
          assert.notEqual(typeof value[i], 'object', `${childPath}[${i}]: primitive list item expected`);
        }
      } else {
        assert.fail(`${childPath}: list widget must define "fields" or "field"`);
      }
    } else {
      assert.ok(
        typeof value === 'string' || typeof value === 'number',
        `${childPath}: scalar field expected for widget "${field.widget}"`
      );
    }
  }
}

test('Decap config.yml targets GitHub OAuth on same-origin Cloudflare Pages with single_file i18n', () => {
  const config = loadConfig();

  assert.equal(config.backend?.name, 'github');
  // The owner/name is the one setting a customer changes on handover (docs/handover.md), so only its shape is fixed.
  assert.match(config.backend?.repo ?? '', /^[\w.-]+\/[\w.-]+$/);
  assert.equal(config.backend?.branch, 'main');
  assert.equal(config.backend?.base_url, undefined, 'base_url must be injected at runtime, not hardcoded');
  assert.equal(config.backend?.auth_endpoint, 'api/auth');

  assert.equal(config.i18n?.structure, 'single_file');
  assert.deepEqual(config.i18n?.locales, ['ru', 'tr', 'kk', 'en']);
  assert.equal(config.i18n?.default_locale, 'ru');

  assert.equal(config.media_folder, 'public/images');
  assert.equal(config.public_folder, '/images');
});

test('Decap schema matches every key of homepage.json across all 4 locales and locks fixed grid sections', () => {
  const config = loadConfig();
  const content = JSON.parse(readFileSync(CONTENT_URL, 'utf8'));

  assert.equal(config.collections?.length, 1);
  const collection = config.collections[0];
  assert.equal(collection.files?.length, 1);
  assert.equal(collection.folder, undefined, 'Must use files collection, not createable folder');

  const fileEntry = collection.files[0];
  assert.equal(fileEntry.file, 'src/content/homepage.json');
  assert.equal(fileEntry.i18n, true);

  for (const locale of ['ru', 'tr', 'kk', 'en']) {
    assertSchemaMatchesData(fileEntry.fields, content[locale], locale);
  }

  const expectedFixedLists = [
    ['header', 'nav', 5],
    ['hero', 'hubCards', 2],
    ['hero', 'destinations', 6],
    ['routes', 'items', 5],
    ['services', 'segments', 3],
    ['services', 'pillars', 3],
    ['values', 'items', 6],
    ['stats', 'items', 4],
  ];
  for (const [section, listKey, count] of expectedFixedLists) {
    const secField = findField(fileEntry.fields, section);
    const listField = findField(secField.fields, listKey);
    assert.equal(listField.allow_add, false, `${section}.${listKey} must lock allow_add: false`);
    assert.equal(listField.min, count, `${section}.${listKey} min must be ${count}`);
    assert.equal(listField.max, count, `${section}.${listKey} max must be ${count}`);
  }

  const calc = findField(fileEntry.fields, 'calculator');
  const tariffs = findField(calc.fields, 'tariffs');
  assert.equal(findField(tariffs.fields, 'currency').i18n, 'duplicate');
  const rates = findField(tariffs.fields, 'rates');
  for (const routeField of rates.fields) {
    for (const modeField of routeField.fields) {
      assert.equal(findField(modeField.fields, 'days').i18n, true);
      assert.equal(findField(modeField.fields, 'perKg').i18n, true);
    }
  }
});

test('/admin/index.html and Cloudflare _headers allow Decap CMS without weakening public CSP', async () => {
  const adminHtml = readFileSync(ADMIN_HTML_URL, 'utf8');
  assert.match(adminHtml, /<meta[^>]+name="robots"[^>]+content="noindex/);
  assert.match(adminHtml, /src="\/admin\/manual-init\.js"/);
  assert.match(adminHtml, /https:\/\/unpkg\.com\/decap-cms@3\.19\.0\/dist\/decap-cms\.js/);
  assert.match(adminHtml, /src="\/admin\/cms\.js"/);

  let registered = null;
  let initConfig = null;
  const origWindow = globalThis.window;
  globalThis.window = {
    location: { origin: 'https://preview.example.pages.dev' },
    CMS: {
      init(opts) {
        initConfig = opts;
      },
      registerEventListener(listener) {
        registered = listener;
      },
    },
  };
  try {
    await import(`../public/admin/manual-init.js?t=${Date.now()}`);
    assert.equal(globalThis.window.CMS_MANUAL_INIT, true);
    await import(`../public/admin/cms.js?t=${Date.now()}`);
  } finally {
    globalThis.window = origWindow;
  }
  assert.equal(initConfig?.config?.backend?.base_url, 'https://preview.example.pages.dev');
  assert.equal(registered?.name, 'preSave');

  const ruTariffs = { currency: 'EUR', rates: { 'tr-kz': { auto: { days: [9, 13], perKg: [1.1, 1.5] } } } };
  const state = {
    data: { calculator: { tariffs: ruTariffs } },
    i18n: {
      tr: { data: { calculator: { tariffs: { currency: 'USD' } } } },
      kk: { data: { calculator: { tariffs: { currency: 'USD' } } } },
      en: { data: { calculator: { tariffs: { currency: 'USD' } } } },
    },
  };
  const makeMap = (obj) => ({
    getIn: (path) => path.reduce((acc, k) => (acc ? acc[k] : undefined), obj),
    hasIn: (path) => path.reduce((acc, k) => (acc && k in acc ? acc[k] : undefined), obj) !== undefined,
    setIn: (path, val) => {
      const clone = structuredClone(obj);
      let cur = clone;
      for (let i = 0; i < path.length - 1; i++) cur = cur[path[i]];
      cur[path[path.length - 1]] = val;
      return makeMap(clone);
    },
  });
  const saved = registered.handler({ entry: makeMap(state) });
  for (const locale of ['tr', 'kk', 'en']) {
    assert.deepEqual(saved.getIn(['i18n', locale, 'data', 'calculator', 'tariffs']), ruTariffs);
  }

  const headers = readFileSync(HEADERS_URL, 'utf8');
  const adminSection = headers.slice(headers.indexOf('/admin/*'));
  assert.ok(headers.includes('/admin/*'), 'Missing /admin/* block in _headers');
  assert.match(adminSection, /!\s*Content-Security-Policy/);
  assert.match(adminSection, /script-src[^;\n]*'unsafe-eval'/);
  assert.match(adminSection, /script-src[^;\n]*https:\/\/unpkg\.com/);
  assert.match(adminSection, /connect-src[^;\n]*https:\/\/api\.github\.com/);

  const publicSection = headers.slice(0, headers.indexOf('/admin/*'));
  assert.doesNotMatch(publicSection, /unsafe-eval/, 'Public /* CSP must stay strict');
});
