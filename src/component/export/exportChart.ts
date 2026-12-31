/** Puts together layout, photos, theme and rasterisation for `toBlob` (OC-11). */
import { OrgChartError } from '../../core/errors';
import { safeColor } from '../../core/export/color';
import { safeScale } from '../../core/export/scale';
import { buildSvg, svgSize, type SvgInput } from '../../core/export/svg';
import type { Layout } from '../../core/layout';
import type { OrgIndex } from '../../core/model';
import type { ConnectorStyle } from '../../core/types';
import type { ExportOptions } from '../types';
import { loadPhotos } from './photos';
import { svgToPng } from './png';
import { colorResolver, readTheme, textMeasurer } from './theme';

/** Canvas areas to try: desktop first, then what mobile browsers accept. */
const AREAS = [67_108_864, 16_777_216];

export interface ExportSource {
  host: HTMLElement;
  index: OrgIndex;
  layout: Layout;
  connector: ConnectorStyle;
}

async function render(source: ExportSource, options: ExportOptions): Promise<Blob> {
  const { host, index, layout, connector } = source;
  const theme = readTheme(host);
  const resolveColor = colorResolver(host);
  const images = [...layout.nodes.keys()].flatMap((id) => {
    const { image } = index.byId.get(id)!;
    return image ? [[id, image] as const] : [];
  });
  const loaded = await loadPhotos(images.map(([, url]) => url));
  const photos = new Map(
    images.flatMap(([id, url]) => (loaded.has(url) ? [[id, loaded.get(url)!] as const] : [])),
  );
  const { background: wanted } = options;
  const background =
    wanted === null ? null : (safeColor(wanted && resolveColor(wanted)) ?? theme.bg);
  const input: Omit<SvgInput, 'scale'> = {
    ...{ layout, index, connector, theme, photos, background, resolveColor },
    measure: textMeasurer(theme.font),
  };

  if (options.type === 'image/svg+xml') {
    return new Blob([buildSvg({ ...input, scale: 1 })], { type: 'image/svg+xml' });
  }
  const size = svgSize(layout);
  let failure: unknown;
  for (const area of AREAS) {
    const scale = safeScale(size, options.scale ?? 2, area);
    try {
      return await svgToPng(buildSvg({ ...input, scale }), {
        width: size.width * scale,
        height: size.height * scale,
      });
    } catch (error) {
      failure = error;
    }
  }
  throw failure;
}

/** Every failure comes out as `OrgChartError` with code `EXPORT_FAILED`. */
export async function exportChart(source: ExportSource, options: ExportOptions): Promise<Blob> {
  try {
    return await render(source, options);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new OrgChartError('EXPORT_FAILED', `The chart could not be exported: ${reason}`);
  }
}
