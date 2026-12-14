import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const DIST = new URL('../dist/', import.meta.url);

const LOCALE_FILES = [
  { locale: 'ru', file: 'index.html', expectedTitle: 'Доставка грузов из Турции и Китая | BASS CARGO' },
  { locale: 'tr', file: 'tr/index.html', expectedTitle: 'Türkiye ve Çin&#39;den Kargo Taşımacılığı | BASS CARGO' },
  { locale: 'kk', file: 'kk/index.html', expectedTitle: 'Түркия мен Қытайдан жүк жеткізу | BASS CARGO' },
  { locale: 'en', file: 'en/index.html', expectedTitle: 'Cargo Delivery from Turkey and China | BASS CARGO' },
];

function readDist(relPath) {
  return readFileSync(new URL(relPath, DIST), 'utf8');
}

function collectCssText() {
  const astroDir = new URL('_astro/', DIST);
  if (!existsSync(astroDir)) return '';
  return readdirSync(astroDir)
    .filter((f) => f.endsWith('.css'))
    .map((f) => readFileSync(join(astroDir.pathname.replace(/^\/([A-Za-z]:)/, '$1'), f), 'utf8'))
    .join('\n');
}

test('dist contains all four locale HTML pages and Cloudflare _headers', () => {
  for (const entry of LOCALE_FILES) {
    assert.equal(existsSync(new URL(entry.file, DIST)), true, `Missing ${entry.file}`);
  }
  assert.equal(existsSync(new URL('_headers', DIST)), true, 'Missing dist/_headers');

  const headers = readDist('_headers');
  assert.match(headers, /Content-Security-Policy:/);
  assert.match(headers, /X-Frame-Options:\s*SAMEORIGIN/);
  assert.match(headers, /X-Content-Type-Options:\s*nosniff/);
  assert.match(headers, /Referrer-Policy:/);
  for (const line of headers.split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const isRoute = line.startsWith('/');
    const isHeader = /^\s{2}[A-Za-z0-9-]+:\s+.+/.test(line);
    assert.equal(isRoute || isHeader, true, `Invalid _headers line: ${line}`);
  }
});

test('all four locale builds have valid SEO, single main, heading order, hreflang, local AVIF/WebP images, and no trackers or iframes', () => {
  for (const entry of LOCALE_FILES) {
    const html = readDist(entry.file);

    assert.match(html, new RegExp(`<html[^>]+lang="${entry.locale}"`));
    assert.ok(html.includes(`<title>${entry.expectedTitle}</title>`), `Title mismatch in ${entry.file}`);
    assert.match(html, /<meta[^>]+name="description"[^>]+content="[^"]{30,}"/);

    for (const code of ['ru', 'tr', 'kk', 'en', 'x-default']) {
      assert.match(html, new RegExp(`<link[^>]+rel="alternate"[^>]+hreflang="${code}"`));
    }

    const mainMatches = html.match(/<main\b/g) || [];
    assert.equal(mainMatches.length, 1, `Expected single <main> in ${entry.file}`);

    const headings = [...html.matchAll(/<h([1-6])\b/g)].map((m) => Number(m[1]));
    assert.equal(headings.filter((h) => h === 1).length, 1, `Expected single <h1> in ${entry.file}`);
    assert.equal(headings[0], 1, `First heading must be h1 in ${entry.file}`);
    for (let i = 1; i < headings.length; i++) {
      assert.ok(
        headings[i] <= headings[i - 1] + 1,
        `Heading level skipped (${headings[i - 1]} -> ${headings[i]}) in ${entry.file}`
      );
    }

    assert.doesNotMatch(html, /<iframe\b/i, `Unexpected eager iframe in ${entry.file}`);
    assert.doesNotMatch(html, /mc\.yandex\.ru|googletagmanager\.com|doubleclick\.net/i);
    assert.doesNotMatch(html, /#986424/i);
    assert.doesNotMatch(html, /dostavka-|kargo-v-|politika-konfidenczialnosti/i);

    const headerMatch = html.match(/<header[\s\S]*?<\/header>/i);
    assert.ok(headerMatch, `Missing <header> in ${entry.file}`);
    for (const hrefMatch of headerMatch[0].matchAll(/href="([^"]+)"/g)) {
      const href = hrefMatch[1];
      const allowed = href.startsWith('#') || ['/', '/tr/', '/kk/', '/en/'].includes(href);
      assert.equal(allowed, true, `Unexpected header link "${href}" in ${entry.file}`);
    }

    assert.match(html, /<img[^>]+src="\/images\/hero-plane\.webp"[^>]+fetchpriority="high"/);
    assert.match(html, /type="image\/avif"/);
    for (const imgTag of html.matchAll(/<img\b[^>]*>/g)) {
      assert.match(imgTag[0], /\bwidth="\d+"/);
      assert.match(imgTag[0], /\bheight="\d+"/);
    }

    for (const stat of ['1500', '3000', '20', '39']) {
      assert.ok(html.includes(`<span>${stat}</span>`), `Missing stat ${stat} in ${entry.file}`);
    }
  }
});

test('Turkish route keeps verbatim reference mission/values, Russian route has cleaned mission, and CSS defines BrandTokens without #986424', () => {
  const trHtml = readDist('tr/index.html');
  assert.ok(
    trHtml.includes(
      'Yurtiçi ve yurtdışında sunmuş olduğumuz hizmetlerde, en güvenilir ve en verimli çözümler sunmak, müşterilerimiz için değer ve farklılık yaratmak, hizmet kalitemizden ödün vermeyerek müşteri memnuniyetine odaklanarak, kazandığımız güvenilirlik ve saygınlığı devam ettirmektir.'
    )
  );
  assert.ok(trHtml.includes('Uluslararası Standartlarda Hizmet Üretmek'));
  assert.ok(trHtml.includes('Sürdürülebilirlik'));

  const ruHtml = readDist('index.html');
  assert.ok(ruHtml.includes('В предоставляемых нами услугах как внутри страны, так и за рубежом'));

  const css = collectCssText() + '\n' + (readDist('index.html').match(/<style[\s\S]*?<\/style>/g) || []).join('\n');
  assert.ok(css.includes('#283566'));
  assert.ok(css.includes('#161e3b'));
  assert.ok(css.includes('#3b5099'));
  assert.ok(css.includes('font-display:swap') || css.includes('font-display: swap'));
  assert.doesNotMatch(css, /#986424/i);
});

test('every locale ships the calculator, the enquiry form without a network action, route-card hooks and the two light scripts', () => {
  for (const entry of LOCALE_FILES) {
    const html = readDist(entry.file);

    assert.match(html, /id="calculator"/);
    assert.match(html, /data-calc-config="[^"]*tariffs/);
    assert.equal((html.match(/data-select-route="/g) || []).length, 5, `5 route cards must target the calculator in ${entry.file}`);
    assert.equal((html.match(/<option value="/g) || []).length, 5);

    const form = html.match(/<form\b[^>]*data-enquiry[^>]*>/);
    assert.ok(form, `Missing enquiry form in ${entry.file}`);
    assert.doesNotMatch(form[0], /\baction=/, 'demo form must not post anywhere');
    for (const name of ['name', 'phone', 'email', 'message']) {
      assert.match(html, new RegExp(`data-enquiry-error="${name}"`));
    }

    assert.match(html, /<script type="module" src="\/scripts\/calculator\.js"/);
    assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)[^>]*>\s*\S/i, 'CSP forbids inline scripts');
  }
});
