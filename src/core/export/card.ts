/** The standard card as SVG markup, mirroring `styles/card.css` (OC-11). */
import { getInitials } from '../initials';
import type { PlacedNode } from '../layout';
import type { OrgNode } from '../types';
import { safeColor } from './color';
import { ellipsize, escapeXml, type MeasureText } from './text';

export interface ExportTheme {
  bg: string;
  surface: string;
  subtle: string;
  fg: string;
  muted: string;
  border: string;
  line: string;
  accent: string;
  radius: number;
  font: string;
}

export interface CardContext {
  theme: ExportTheme;
  measure: MeasureText;
  /** Turns any CSS colour of the data (variables, mixes) into a plain one. */
  resolveColor: (value: string) => string | null;
}

const PADDING = 12;
const GAP = 10;

/** Name, title and tag, as many as fit in the height, centred vertically. */
function textLines(node: OrgNode, box: PlacedNode, left: number, context: CardContext): string {
  const { theme, measure } = context;
  const width = box.x + box.width - PADDING - left;
  const rows = [
    { text: node.name, size: 14, weight: 600, height: 18, color: theme.fg },
    { text: node.title, size: 12, weight: 400, height: 16, color: theme.muted },
    { text: node.tag, size: 12, weight: 400, height: 16, color: theme.muted },
  ].filter((row) => row.text);
  let total = rows.reduce((sum, row) => sum + row.height, 0);
  while (rows.length > 0 && total > box.height - 4) total -= rows.pop()!.height;

  let top = box.y + (box.height - total) / 2;
  return rows
    .map(({ text, size, weight, height, color }) => {
      const baseline = top + height / 2 + size * 0.35;
      top += height;
      const fitted = ellipsize(text!, width, (value) => measure(value, size, weight));
      return `<text x="${left}" y="${baseline}" font-size="${size}" font-weight="${weight}" fill="${color}">${escapeXml(fitted)}</text>`;
    })
    .join('');
}

/** `key` makes the clip path ids unique. */
export function cardSvg(
  node: OrgNode,
  box: PlacedNode,
  photo: string | undefined,
  key: number,
  context: CardContext,
): string {
  const { theme } = context;
  const { x, y, width, height } = box;
  const own = node.color ? safeColor(context.resolveColor(node.color)) : null;
  const accent = own ?? theme.accent;
  const radius = Math.max(0, Math.min(theme.radius, width / 2, height / 2));
  const size = Math.max(0, Math.min(44, height - 12, width / 3));
  const [cx, cy] = [x + PADDING + size / 2, y + height / 2];
  const clip = `roc-photo-${key}`;
  const avatar = photo
    ? `<clipPath id="${clip}"><circle cx="${cx}" cy="${cy}" r="${size / 2}"/></clipPath>` +
      `<image href="${escapeXml(photo)}" x="${cx - size / 2}" y="${cy - size / 2}" width="${size}" height="${size}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${clip})"/>`
    : // The text never sits on the colour of the data.
      `<text x="${cx}" y="${cy + 5}" font-size="14" font-weight="600" text-anchor="middle" fill="${theme.fg}">${escapeXml(getInitials(node.name))}</text>`;

  return (
    `<g><rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${radius}" fill="${theme.surface}" stroke="${theme.border}"/>` +
    `<path d="M ${x + radius} ${y + 1.5} H ${x + width - radius}" stroke="${accent}" stroke-width="3" stroke-linecap="round"/>` +
    `<circle cx="${cx}" cy="${cy}" r="${size / 2}" fill="${theme.subtle}"/>${avatar}` +
    `<circle cx="${cx}" cy="${cy}" r="${size / 2}" fill="none" stroke="${accent}" stroke-width="2"/>` +
    `${textLines(node, box, x + PADDING + size + GAP, context)}</g>`
  );
}
