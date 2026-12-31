/**
 * The whole chart as a standalone SVG string (OC-11): no DOM and no `foreignObject`.
 * An empty chart gives a blank image of the margin size rather than an error.
 */
import { connectorPath } from '../connectors';
import type { Layout } from '../layout';
import type { OrgIndex } from '../model';
import type { ConnectorStyle, NodeSize } from '../types';
import { cardSvg, type CardContext } from './card';
import { escapeXml } from './text';

const MARGIN = 24;

/** Unscaled size of the image of a layout. */
export const svgSize = ({ width, height }: Layout): NodeSize => ({
  width: Math.ceil(width) + MARGIN * 2,
  height: Math.ceil(height) + MARGIN * 2,
});

export interface SvgInput extends CardContext {
  layout: Layout;
  index: OrgIndex;
  connector: ConnectorStyle;
  /** Data URLs by node id; a missing entry shows the initials. */
  photos: ReadonlyMap<string, string>;
  /** Already validated colour, or `null` for transparent. */
  background: string | null;
  /** Multiplies the intrinsic size, not the coordinates. */
  scale: number;
}

export function buildSvg(input: SvgInput): string {
  const { layout, index, theme, scale } = input;
  const { width, height } = svgSize(layout);
  const lines = layout.edges
    .map((edge) => `<path d="${connectorPath(edge, input.connector)}"/>`)
    .join('');
  const cards = [...layout.nodes.values()]
    .map((box, i) => cardSvg(index.byId.get(box.id)!, box, input.photos.get(box.id), i, input))
    .join('');
  const background = input.background
    ? `<rect width="100%" height="100%" fill="${input.background}"/>`
    : '';
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width * scale}" height="${height * scale}" viewBox="0 0 ${width} ${height}" font-family="${escapeXml(theme.font)}">` +
    `${background}<g transform="translate(${MARGIN} ${MARGIN})">` +
    `<g fill="none" stroke="${theme.line}" stroke-width="1.5">${lines}</g>${cards}</g></svg>`
  );
}
