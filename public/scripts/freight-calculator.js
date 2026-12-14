// Pure FreightCalculator core: no DOM, no globals. Shared by the page script and the tests.

const round2 = (n) => Math.round(n * 100) / 100;
const own = (obj, key) => (Object.hasOwn(obj, key) ? obj[key] : undefined);
const isPositive = (n) => typeof n === 'number' && Number.isFinite(n) && n > 0;

// "1,8" and "1.8" both mean 1.8; blanks and junk give NaN.
export function parseDecimal(text) {
  const s = String(text ?? '').trim().replace(',', '.');
  return /^\d*\.?\d+$|^\d+\.$/.test(s) ? Number(s) : NaN;
}

export function computeFreight({ routeId, mode, weightKg, volumeM3 }, tariffs) {
  const routeRates = own(tariffs.rates, routeId);
  if (!routeRates) return { ok: false, error: 'route' };
  const rate = own(routeRates, mode);
  if (!rate) return { ok: false, error: 'mode' };
  if (!isPositive(weightKg)) return { ok: false, error: 'weight' };
  if (!isPositive(volumeM3)) return { ok: false, error: 'volume' };

  const volumetricKg = volumeM3 * tariffs.volumetricKgPerM3[mode];
  const basis = weightKg >= volumetricKg ? 'weight' : 'volume';
  const chargeableKg = basis === 'weight' ? weightKg : volumetricKg;
  return {
    ok: true,
    density: round2(weightKg / volumeM3),
    chargeableKg,
    basis,
    days: rate.days,
    price: rate.perKg.map((perKg) => Math.round(chargeableKg * perKg)),
    currency: tariffs.currency,
  };
}

// "{key}" placeholders from a locale template; unknown keys stay visible so a typo in content is noticed.
export function fillTemplate(template, values) {
  return template.replace(/\{(\w+)\}/g, (whole, key) => (Object.hasOwn(values, key) ? String(values[key]) : whole));
}

// An empty number gives the "pick a contact" form of the link.
export function whatsappUrl(number, text) {
  return `https://wa.me/${String(number).replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
}
