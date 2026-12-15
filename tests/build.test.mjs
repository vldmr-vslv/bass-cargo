import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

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

function cssOfPage(html) {
  const inline = (html.match(/<style[\s\S]*?<\/style>/g) || []).join('\n');
  const linked = [...html.matchAll(/<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"/g)]
    .map((m) => readDist(m[1].replace(/^\//, '')))
    .join('\n');
  return inline + '\n' + linked;
}

test('dist contains all four locale HTML pages and Cloudflare _headers', () => {
  for (const entry of LOCALE_FILES) {
    assert.equal(existsSync(new URL(entry.file, DIST)), true, `Missing ${entry.file}`);
  }
  assert.equal(existsSync(new URL('_headers', DIST)), true, 'Missing dist/_headers');
  assert.equal(existsSync(new URL('admin/index.html', DIST)), true, 'Missing dist/admin/index.html');
  assert.equal(existsSync(new URL('admin/config.yml', DIST)), true, 'Missing dist/admin/config.yml');

  const headers = readDist('_headers');
  assert.match(headers, /Content-Security-Policy:/);
  assert.match(headers, /X-Frame-Options:\s*SAMEORIGIN/);
  assert.match(headers, /X-Content-Type-Options:\s*nosniff/);
  assert.match(headers, /Referrer-Policy:/);
  for (const line of headers.split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const isRoute = line.startsWith('/');
    const isHeader = /^\s{2}[A-Za-z0-9-]+:\s+.+/.test(line);
    const isDetach = /^\s{2}!\s+[A-Za-z0-9-]+$/.test(line);
    assert.equal(isRoute || isHeader || isDetach, true, `Invalid _headers line: ${line}`);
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

  const css = cssOfPage(readDist('index.html'));
  assert.ok(css.includes('#283566'));
  assert.ok(css.includes('#161e3b'));
  assert.ok(css.includes('#3b5099'));
  assert.ok(css.includes('font-display:swap') || css.includes('font-display: swap'));
  assert.ok(css.includes('/fonts/onest-cyrillic.woff2'));
  assert.ok(css.includes('/fonts/onest-cyrillic-ext.woff2'));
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

test('/brandbook renders in Russian with all 6 sections, one h1, ordered headings and noindex', () => {
  assert.equal(existsSync(new URL('brandbook/index.html', DIST)), true, 'Missing dist/brandbook/index.html');
  const html = readDist('brandbook/index.html');

  assert.match(html, /<html[^>]+lang="ru"/);
  assert.match(html, /<meta[^>]+name="robots"[^>]+content="noindex/);
  assert.doesNotMatch(html, /<iframe\b/i);
  assert.doesNotMatch(html, /#986424/i);
  assert.equal((html.match(/<main\b/g) || []).length, 1, 'Expected single <main>');

  const headings = [...html.matchAll(/<h([1-6])\b/g)].map((m) => Number(m[1]));
  assert.equal(headings.filter((h) => h === 1).length, 1, 'Expected single <h1>');
  assert.equal(headings[0], 1, 'First heading must be h1');
  for (let i = 1; i < headings.length; i++) {
    assert.ok(headings[i] <= headings[i - 1] + 1, `Heading level skipped (${headings[i - 1]} -> ${headings[i]})`);
  }
  assert.equal(headings.filter((h) => h === 2).length, 6, 'Expected 6 <h2> sections');
  for (const id of ['logo', 'palette', 'typography', 'geometry', 'photo', 'ui']) {
    assert.match(html, new RegExp(`<section[^>]+id="${id}"`), `Missing section #${id}`);
  }

  for (const imgTag of html.matchAll(/<img\b[^>]*>/g)) {
    assert.match(imgTag[0], /\bwidth="\d+"/);
    assert.match(imgTag[0], /\bheight="\d+"/);
  }
});

test('/brandbook shows the real token values and ships print rules for a clean PDF', () => {
  const html = readDist('brandbook/index.html');
  for (const token of ['--color-primary', '#283566', '--color-deep', '#161e3b', '--color-accent', '#3b5099', 'Lexend', 'Onest']) {
    assert.ok(html.includes(token), `Missing token ${token} on /brandbook`);
  }

  const css = cssOfPage(html);
  assert.match(css, /@media print/);
  assert.match(css, /print-color-adjust:\s*exact/);
  assert.match(css, /break-inside:\s*avoid/);
});

test('every locale footer links to /brandbook while the header menu stays clean', () => {
  for (const entry of LOCALE_FILES) {
    const html = readDist(entry.file);
    const footer = html.match(/<footer[\s\S]*?<\/footer>/i);
    const header = html.match(/<header[\s\S]*?<\/header>/i);
    assert.ok(footer && header, `Missing footer/header in ${entry.file}`);
    assert.match(footer[0], /href="\/brandbook\/?"/, `Missing footer link in ${entry.file}`);
    assert.doesNotMatch(header[0], /brandbook/i, `Header must not link to brandbook in ${entry.file}`);
  }
});
