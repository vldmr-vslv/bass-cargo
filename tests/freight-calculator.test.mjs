import test from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { computeFreight, parseDecimal, fillTemplate, whatsappUrl } from '../public/scripts/freight-calculator.js';

// Fixture table: numbers are chosen so every expected value below is a hand-worked literal.
const TARIFFS = {
  currency: 'USD',
  volumetricKgPerM3: { auto: 250, air: 167, sea: 1000 },
  rates: {
    'tr-x': {
      auto: { days: [5, 9], perKg: [1, 2] },
      air: { days: [2, 4], perKg: [4, 6] },
    },
    'cn-x': {
      sea: { days: [30, 40], perKg: [0.1, 0.2] },
    },
  },
};

test('dense cargo is billed by actual weight: density, days and price range', () => {
  const r = computeFreight({ routeId: 'tr-x', mode: 'auto', weightKg: 500, volumeM3: 1 }, TARIFFS);
  assert.deepEqual(r, {
    ok: true,
    density: 500,
    chargeableKg: 500,
    basis: 'weight',
    days: [5, 9],
    price: [500, 1000],
    currency: 'USD',
  });
});

test('bulky cargo is billed by volume (volume x mode factor)', () => {
  const r = computeFreight({ routeId: 'tr-x', mode: 'auto', weightKg: 100, volumeM3: 2 }, TARIFFS);
  assert.equal(r.density, 50);
  assert.equal(r.basis, 'volume');
  assert.equal(r.chargeableKg, 500);
  assert.deepEqual(r.price, [500, 1000]);
});

test('fractional inputs keep two decimals of density and round the price to whole units', () => {
  const r = computeFreight({ routeId: 'tr-x', mode: 'auto', weightKg: 20.4, volumeM3: 0.05 }, TARIFFS);
  assert.equal(r.density, 408);
  assert.equal(r.basis, 'weight');
  assert.deepEqual(r.price, [20, 41]);
});

test('heavy dense sea cargo uses its own factor and rate row', () => {
  const r = computeFreight({ routeId: 'cn-x', mode: 'sea', weightKg: 24000, volumeM3: 20 }, TARIFFS);
  assert.equal(r.density, 1200);
  assert.equal(r.basis, 'weight');
  assert.deepEqual(r.days, [30, 40]);
  assert.deepEqual(r.price, [2400, 4800]);
});

test('a swapped tariff table changes price and days, nothing else is hard-coded', () => {
  const other = structuredClone(TARIFFS);
  other.currency = 'EUR';
  other.rates['tr-x'].auto = { days: [1, 2], perKg: [10, 20] };
  const r = computeFreight({ routeId: 'tr-x', mode: 'auto', weightKg: 500, volumeM3: 1 }, other);
  assert.deepEqual([r.currency, r.days, r.price], ['EUR', [1, 2], [5000, 10000]]);
});

test('zero, negative, empty, non-finite weight or volume are rejected with the offending field', () => {
  const base = { routeId: 'tr-x', mode: 'auto', weightKg: 10, volumeM3: 1 };
  for (const bad of [0, -5, NaN, Infinity, '', null, undefined]) {
    assert.deepEqual(computeFreight({ ...base, weightKg: bad }, TARIFFS), { ok: false, error: 'weight' });
    assert.deepEqual(computeFreight({ ...base, volumeM3: bad }, TARIFFS), { ok: false, error: 'volume' });
  }
});

test('unknown route and a mode the route does not offer are rejected', () => {
  const base = { weightKg: 10, volumeM3: 1 };
  assert.deepEqual(computeFreight({ ...base, routeId: 'nope', mode: 'auto' }, TARIFFS), { ok: false, error: 'route' });
  assert.deepEqual(computeFreight({ ...base, routeId: 'tr-x', mode: 'sea' }, TARIFFS), { ok: false, error: 'mode' });
  assert.deepEqual(computeFreight({ ...base, routeId: 'tr-x', mode: 'toString' }, TARIFFS), { ok: false, error: 'mode' });
  assert.deepEqual(computeFreight({ ...base, routeId: 'constructor', mode: 'auto' }, TARIFFS), { ok: false, error: 'route' });
});

test('parseDecimal reads dot and comma decimals and returns NaN for blanks and junk', () => {
  assert.equal(parseDecimal('1,8'), 1.8);
  assert.equal(parseDecimal(' 250 '), 250);
  assert.equal(parseDecimal('0.05'), 0.05);
  assert.ok(Number.isNaN(parseDecimal('')));
  assert.ok(Number.isNaN(parseDecimal('abc')));
  assert.ok(Number.isNaN(parseDecimal('1,2,3')));
});


test('fillTemplate puts cargo parameters into a localized sentence and leaves unknown keys visible', () => {
  const tpl = 'Route: {route}; {mode}; {weight} kg; {volume} m3; {density} kg/m3; {missing}';
  const text = fillTemplate(tpl, { route: 'IST -> MOW', mode: 'Auto', weight: 500, volume: 1.5, density: 333.33 });
  assert.equal(text, 'Route: IST -> MOW; Auto; 500 kg; 1.5 m3; 333.33 kg/m3; {missing}');
});

test('whatsappUrl encodes the text, with or without a recipient number', () => {
  assert.equal(whatsappUrl('+90 555 000 00 01', 'Привет & 100% кг'), 'https://wa.me/905550000001?text=%D0%9F%D1%80%D0%B8%D0%B2%D0%B5%D1%82%20%26%20100%25%20%D0%BA%D0%B3');
  assert.equal(whatsappUrl('', 'hi there'), 'https://wa.me/?text=hi%20there');
});


test('the shipped homepage tariffs price every route and mode in every locale', () => {
  const doc = JSON.parse(readFileSync(new URL('../src/content/homepage.json', import.meta.url), 'utf8'));
  for (const [locale, content] of Object.entries(doc)) {
    const { tariffs } = content.calculator;
    for (const [routeId, modes] of Object.entries(tariffs.rates)) {
      for (const mode of Object.keys(modes)) {
        const r = computeFreight({ routeId, mode, weightKg: 100, volumeM3: 1 }, tariffs);
        assert.equal(r.ok, true, `${locale}/${routeId}/${mode}`);
        assert.ok(r.price[0] > 0 && r.price[0] <= r.price[1], `${locale}/${routeId}/${mode} price range`);
        assert.ok(r.days[0] <= r.days[1]);
      }
    }
  }
});

