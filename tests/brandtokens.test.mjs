import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseTokens } from '../src/lib/brandTokens.ts';

test('parseTokens reads :root custom properties with their group and ignores everything else', () => {
  const css = `
    @font-face { font-family: 'X'; src: url('/a.woff2'); }
    :root {
      --color-primary: #283566;
      --text-hero: clamp(2.25rem, 4.8vw, 4.1rem);
      --border-thin: 1px solid var(--color-border);
      --shadow-soft: 0 8px 24px rgba(12, 18, 34, 0.05);
    }
    .btn { --local: 1px; }
  `;
  assert.deepEqual(parseTokens(css), [
    { name: '--color-primary', value: '#283566', group: 'color' },
    { name: '--text-hero', value: 'clamp(2.25rem, 4.8vw, 4.1rem)', group: 'text' },
    { name: '--border-thin', value: '1px solid var(--color-border)', group: 'border' },
    { name: '--shadow-soft', value: '0 8px 24px rgba(12, 18, 34, 0.05)', group: 'shadow' },
  ]);
});

test('the shipped tokens.css exposes the brand palette, Lexend and strict radii', () => {
  const tokens = parseTokens(readFileSync(new URL('../src/styles/tokens.css', import.meta.url), 'utf8'));
  const value = (name) => tokens.find((t) => t.name === name)?.value;

  assert.equal(value('--color-primary'), '#283566');
  assert.equal(value('--color-deep'), '#161e3b');
  assert.equal(value('--color-accent'), '#3b5099');
  assert.equal(value('--color-abyss'), '#070f18');
  assert.match(value('--font-sans'), /^'Lexend', 'Onest'/);
  assert.equal(value('--container-max'), '1400px');
  for (const radius of ['--radius-sm', '--radius-md', '--radius-lg']) {
    const px = Number.parseInt(value(radius), 10);
    assert.ok(px >= 3 && px <= 6, `${radius} must stay within 3..6px`);
  }
});
