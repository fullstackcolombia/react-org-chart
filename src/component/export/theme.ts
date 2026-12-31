/** Reads the active theme and measures text in the browser for the export. */
import type { ExportTheme } from '../../core/export/card';
import { safeColor } from '../../core/export/color';
import { approximateWidth, type MeasureText } from '../../core/export/text';

/** Used when the stylesheet is not loaded. */
const FALLBACK: ExportTheme = {
  bg: '#ffffff',
  surface: '#ffffff',
  subtle: '#eef1f4',
  fg: '#1f2328',
  muted: '#59636e',
  border: '#d8dee4',
  line: '#818b98',
  accent: '#2563eb',
  radius: 10,
  font: 'system-ui, sans-serif',
};

/** Resolves `var()`, `color-mix()`... by letting the browser compute them. */
export function colorResolver(host: HTMLElement) {
  return (value: string): string | null => {
    if (safeColor(value)) return value.trim();
    const probe = document.createElement('span');
    probe.style.color = value;
    host.appendChild(probe);
    const computed = probe.style.color ? getComputedStyle(probe).color : '';
    probe.remove();
    return safeColor(computed);
  };
}

export function readTheme(host: HTMLElement): ExportTheme {
  const style = getComputedStyle(host);
  const resolve = colorResolver(host);
  const read = (name: string) => style.getPropertyValue(`--roc-${name}`).trim();
  const color = (name: Exclude<keyof ExportTheme, 'radius' | 'font'>) =>
    safeColor(resolve(read(name))) ?? FALLBACK[name];
  return {
    bg: color('bg'),
    surface: color('surface'),
    subtle: color('subtle'),
    fg: color('fg'),
    muted: color('muted'),
    border: color('border'),
    line: color('line'),
    accent: color('accent'),
    radius: parseFloat(read('radius')) || FALLBACK.radius,
    font: style.fontFamily || FALLBACK.font,
  };
}

export function textMeasurer(font: string): MeasureText {
  const context = document.createElement('canvas').getContext('2d');
  if (!context) return approximateWidth;
  return (text, size, weight) => {
    context.font = `${weight} ${size}px ${font}`;
    return context.measureText(text).width;
  };
}
