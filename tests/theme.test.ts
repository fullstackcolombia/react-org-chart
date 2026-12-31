// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { LABELS } from '../src/component/labels';
import card from '../src/styles/card.css?raw';
import chart from '../src/styles/chart.css?raw';
import drag from '../src/styles/drag.css?raw';
import theme from '../src/styles/theme.css?raw';
import toolbar from '../src/styles/toolbar.css?raw';

const variables = (block: string) =>
  Object.fromEntries(
    [...block.matchAll(/(--roc-[\w-]+):\s*([^;]+);/g)].map((match) => [match[1]!, match[2]!]),
  );
const block = (selector: string, from = 0) => {
  const start = theme.indexOf(selector, from);
  return variables(theme.slice(start, theme.indexOf('}', start)));
};

const light = block(':where(.roc-root)');
const dark = block(":where(.roc-root[data-theme='dark'])");
const auto = block(":where(.roc-root[data-theme='auto'])");

/** WCAG relative luminance of `#rrggbb`. */
function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const channel = parseInt(hex.slice(i, i + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}
function contrast(a: string, b: string) {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high! + 0.05) / (low! + 0.05);
}

const TEXT = [
  ['fg', 'bg'],
  ['fg', 'surface'],
  ['fg', 'subtle'],
  ['muted', 'bg'],
  ['muted', 'surface'],
] as const;
// Focus, selection, match and path; drop targets; lines and control borders.
const INTERFACE = ['fg', 'accent', 'ok', 'danger', 'line'].flatMap((color) =>
  ['bg', 'surface'].map((back) => [color, back] as const),
);

describe('theme', () => {
  it('follows the system with exactly the dark palette', () => {
    expect(auto).toEqual(dark);
  });

  it.each([
    ['light', light],
    ['dark', dark],
  ])('meets AA contrast in %s', (_, palette) => {
    const failures = [
      ...TEXT.map((pair) => [...pair, 4.5] as const),
      ...INTERFACE.map((pair) => [...pair, 3] as const),
    ].flatMap(([color, back, minimum]) => {
      const ratio = contrast(palette[`--roc-${color}`]!, palette[`--roc-${back}`]!);
      return ratio >= minimum ? [] : [`${color} on ${back}: ${ratio.toFixed(2)}`];
    });
    expect(failures).toEqual([]);
  });

  it('defines every public variable in theme.css only', () => {
    for (const sheet of [card, chart, drag, toolbar]) {
      expect(sheet).toContain('.roc-');
      expect(sheet).not.toMatch(/--roc-[\w-]+\s*:/);
    }
  });
});

it('has the same labels in every language', () => {
  expect(Object.keys(LABELS.es).sort()).toEqual(Object.keys(LABELS.en).sort());
  const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();
  for (const key of Object.keys(LABELS.en) as (keyof typeof LABELS.en)[]) {
    expect(placeholders(LABELS.es[key]), key).toEqual(placeholders(LABELS.en[key]));
  }
});
