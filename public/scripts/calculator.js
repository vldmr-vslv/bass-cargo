import { computeFreight, parseDecimal, fillTemplate, whatsappUrl } from './freight-calculator.js';

// Thin DOM glue: all arithmetic lives in freight-calculator.js. No dependencies.
const panel = document.querySelector('[data-calc]');
if (panel) {
  const cfg = JSON.parse(panel.getAttribute('data-calc-config') || '{}');
  const lang = document.documentElement.lang || 'en';
  const $ = (sel) => panel.querySelector(sel);
  const routeEl = $('[data-calc-route]');
  const weightEl = $('[data-calc-weight]');
  const volumeEl = $('[data-calc-volume]');
  const radios = [...panel.querySelectorAll('input[name="calc-mode"]')];
  const resultEl = $('[data-calc-result]');
  const emptyEl = $('[data-calc-empty]');
  const actionsEl = $('[data-calc-actions]');
  const waNotice = $('[data-calc-wa-notice]');
  const waText = $('[data-calc-wa-text]');
  const num = new Intl.NumberFormat(lang, { maximumFractionDigits: 2 });
  const money = new Intl.NumberFormat(lang, { style: 'currency', currency: cfg.tariffs.currency, maximumFractionDigits: 0 });
  let summary = '';

  const out = (key, text) => (panel.querySelector(`[data-out="${key}"]`).textContent = text);
  const setError = (field, on) => {
    panel.querySelector(`[data-calc-error="${field}"]`).hidden = !on;
    (field === 'weight' ? weightEl : volumeEl).setAttribute('aria-invalid', on ? 'true' : 'false');
  };
  const selectedMode = () => radios.find((r) => r.checked)?.value;

  const syncModes = () => {
    const offered = Object.keys(cfg.tariffs.rates[routeEl.value] || {});
    radios.forEach((r) => (r.disabled = !offered.includes(r.value)));
    if (!radios.some((r) => r.checked && !r.disabled)) {
      const first = radios.find((r) => !r.disabled);
      if (first) first.checked = true;
    }
  };

  const showResult = (r, weight, volume) => {
    out('density', num.format(r.density));
    out('days', `${r.days[0]}-${r.days[1]} ${cfg.daysUnit}`);
    out('price', `${money.format(r.price[0])} - ${money.format(r.price[1])}`);
    out('basis', cfg.basis[r.basis]);
    const mode = radios.find((x) => x.checked).nextElementSibling.textContent;
    summary = fillTemplate(cfg.summaryTemplate, {
      route: routeEl.selectedOptions[0].dataset.title,
      mode,
      weight: num.format(weight),
      volume: num.format(volume),
      density: num.format(r.density),
    });
  };

  const recalc = () => {
    syncModes();
    waNotice.hidden = true;
    const weight = parseDecimal(weightEl.value);
    const volume = parseDecimal(volumeEl.value);
    const r = computeFreight(
      { routeId: routeEl.value, mode: selectedMode(), weightKg: weight, volumeM3: volume },
      cfg.tariffs
    );
    // A blank field is "not typed yet", not an error; each field is judged on its own.
    const typedButBad = (el, n) => el.value.trim() !== '' && !(n > 0);
    setError('weight', typedButBad(weightEl, weight));
    setError('volume', typedButBad(volumeEl, volume));
    if (r.ok) showResult(r, weight, volume);
    resultEl.hidden = actionsEl.hidden = !r.ok;
    emptyEl.hidden = r.ok;
  };

  panel.addEventListener('input', recalc);
  panel.addEventListener('change', recalc);

  // Route cards above: pick the route (scrolling is the page's shared #anchor handler).
  document.querySelectorAll('[data-select-route]').forEach((link) =>
    link.addEventListener('click', () => {
      routeEl.value = link.getAttribute('data-select-route');
      recalc();
    })
  );

  const form = document.querySelector('[data-enquiry]');
  const field = (name) => form.elements[name];
  const message = field('message');

  $('[data-calc-to-enquiry]').addEventListener('click', () => {
    message.value = summary;
    showEnquiryError('message', false);
    message.focus();
  });
  $('[data-calc-to-whatsapp]').addEventListener('click', () => {
    if (cfg.whatsappNumber) {
      window.open(whatsappUrl(cfg.whatsappNumber, summary), '_blank', 'noopener');
    } else {
      waText.textContent = summary;
      waNotice.hidden = false;
    }
  });

  // Enquiry form: validate, never send anything.
  const phoneOk = (v) => /^\+?[\d\s().-]+$/.test(v) && v.replace(/\D/g, '').length >= 7 && v.replace(/\D/g, '').length <= 15;
  const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  function showEnquiryError(name, on) {
    form.querySelector(`[data-enquiry-error="${name}"]`).hidden = !on;
    field(name).setAttribute('aria-invalid', on ? 'true' : 'false');
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const value = (name) => field(name).value.trim();
    const bad = {
      name: value('name') === '',
      phone: value('phone') !== '' && !phoneOk(value('phone')),
      email: value('email') !== '' && !emailOk(value('email')),
      message: value('message') === '',
    };
    for (const name of Object.keys(bad)) showEnquiryError(name, bad[name]);
    const firstBad = Object.keys(bad).find((name) => bad[name]);
    form.querySelector('[data-enquiry-notice]').hidden = Boolean(firstBad);
    if (firstBad) field(firstBad).focus();
  });
}
