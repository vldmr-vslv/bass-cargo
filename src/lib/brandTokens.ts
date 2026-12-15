export interface BrandToken {
  name: string;
  value: string;
  group: string;
}

/** Reads the custom properties declared in the `:root` block of a stylesheet (the BrandTokens source of truth). */
export function parseTokens(css: string): BrandToken[] {
  const root = css.match(/:root\s*\{([^}]*)\}/);
  if (!root) return [];
  return [...root[1].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map(([, name, value]) => ({
    name,
    value: value.trim(),
    group: name.slice(2).split('-')[0],
  }));
}
