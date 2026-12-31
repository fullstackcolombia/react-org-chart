// @vitest-environment jsdom
import { act, render } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { OrgChart, OrgChartError, type OrgChartHandle, type OrgChartProps } from '../src';
import { loadPhotos } from '../src/component/export/photos';
import { safeColor } from '../src/core/export/color';
import { safeScale } from '../src/core/export/scale';
import { ellipsize, escapeXml } from '../src/core/export/text';
import { useMeasurableDom } from './dom';
import { node } from './helpers';

useMeasurableDom();

const read = (blob: Blob) =>
  new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.readAsText(blob);
  });

const nasty = [
  {
    ...node('a'),
    name: 'Ana <b>&"\'\u0001 Peña 👩‍👩‍👧',
    title: '</text><script>x</script>',
    color: 'red"/><script>x</script>',
    image: 'https://blocked.test/a.png',
  },
  { ...node('b', 'a'), name: 'Niño', color: '#ff0000', image: 'https://ok.test/b.png' },
  { ...node('c', 'b'), name: 'Folded', image: 'data:image/png;base64,"><script>' },
];

function chart(props: Partial<OrgChartProps> = {}) {
  const ref = createRef<OrgChartHandle>();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  render(<OrgChart ref={ref} value={nasty} {...props} />);
  return ref.current!;
}

function stubFetch() {
  const fetch = vi.fn(async (url: string) => {
    if (url.includes('blocked')) throw new TypeError('CORS');
    return { ok: true, blob: async () => new Blob(['img'], { type: 'image/png' }) };
  });
  vi.stubGlobal('fetch', fetch);
  return fetch;
}

async function svgOf(handle: OrgChartHandle, options = {}) {
  const blob = await handle.toBlob({ type: 'image/svg+xml', ...options });
  expect(blob.type).toBe('image/svg+xml');
  const text = await read(blob);
  const document = new DOMParser().parseFromString(text, 'image/svg+xml');
  expect(document.querySelector('parsererror')).toBeNull();
  return { text, document };
}

describe('export helpers', () => {
  it('escapes text, rejects unsafe colours and keeps emoji whole', () => {
    expect(escapeXml('<a & "b">\u0000\uD800')).toBe('&lt;a &amp; &quot;b&quot;&gt;');
    expect(safeColor(' rgb(1, 2, 3) ')).toBe('rgb(1, 2, 3)');
    for (const bad of ['red"/>', 'url(#x)', 'var(--x)', 'a;b', '']) {
      expect(safeColor(bad)).toBeNull();
    }
    const measure = (text: string) => Array.from(new Intl.Segmenter().segment(text)).length;
    expect(ellipsize('ab👩‍👩‍👧cd', 4, measure)).toBe('ab👩‍👩‍👧…');
    expect(ellipsize('abc', 3, measure)).toBe('abc');
  });

  it('lowers the scale to fit a canvas', () => {
    expect(safeScale({ width: 100, height: 100 }, 2, 1e8)).toBe(2);
    expect(safeScale({ width: 100_000, height: 100 }, 2, 1e9)).toBeCloseTo(0.16384);
    const scale = safeScale({ width: 10_000, height: 10_000 }, 2, 1e6);
    expect(scale * scale * 1e8).toBeCloseTo(1e6);
  });

  it('downloads a few photos at a time and gives up on slow ones', async () => {
    vi.useFakeTimers();
    let running = 0;
    let most = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn(
        (_: string, { signal }: { signal: AbortSignal }) =>
          new Promise((_resolve, reject) => {
            most = Math.max(most, ++running);
            signal.addEventListener('abort', () => {
              running--;
              reject(new Error('aborted'));
            });
          }),
      ),
    );
    const done = loadPhotos(Array.from({ length: 20 }, (_, i) => `/${i}.png`));
    await vi.advanceTimersByTimeAsync(40_000);
    expect((await done).size).toBe(0);
    expect(most).toBe(6);
  });
});

describe('toBlob', () => {
  it('builds safe SVG with the standard card, photos or initials', async () => {
    stubFetch();
    const handle = chart({ renderNode: () => <b>custom</b>, defaultCollapsedIds: ['b'] });
    const { text, document } = await svgOf(handle);
    expect(document.querySelector('script, foreignObject, b')).toBeNull();
    expect(text).not.toContain('custom');
    expect(text).not.toContain('Folded');
    expect(text).toContain('Niño');
    expect(text).toContain('#ff0000');
    // The blocked photo shows initials; the readable one is embedded.
    expect(document.querySelectorAll('image')).toHaveLength(1);
    expect(document.querySelector('image')!.getAttribute('href')).toMatch(/^data:image\/png/);
    expect(document.querySelectorAll('[onload], [onerror]')).toHaveLength(0);
  });

  it('includes folded branches on request and keeps hostile data as text', async () => {
    stubFetch();
    const handle = chart({ defaultCollapsedIds: ['b'] });
    const { text, document } = await svgOf(handle, { includeCollapsed: true, background: null });
    expect(text).toContain('Folded');
    expect(document.querySelector('script')).toBeNull();
    expect(document.querySelector('svg > rect')).toBeNull();
  });

  it('gives a blank image for an empty chart', async () => {
    const { document } = await svgOf(chart({ value: [] }));
    expect(document.documentElement.getAttribute('width')).toBe('48');
    expect(document.querySelector('g rect')).toBeNull();
  });

  function stubCanvas(results: (Blob | null)[]) {
    const sizes: number[][] = [];
    vi.stubGlobal(
      'Image',
      class {
        onload?: () => void;
        set src(_: string) {
          queueMicrotask(() => this.onload?.());
        }
      },
    );
    URL.createObjectURL = vi.fn(() => 'blob:x');
    URL.revokeObjectURL = vi.fn();
    HTMLCanvasElement.prototype.toBlob = function (callback) {
      sizes.push([this.width, this.height]);
      callback(results.shift() ?? null);
    };
    return sizes;
  }

  it('paints a PNG at twice the size and releases the URL', async () => {
    stubFetch();
    const png = new Blob(['png'], { type: 'image/png' });
    const sizes = stubCanvas([png]);
    const handle = chart({ value: [node('a')] });
    vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValue({
      drawImage: vi.fn(),
      measureText: () => ({ width: 10 }),
    } as unknown as CanvasRenderingContext2D);
    await expect(handle.toBlob()).resolves.toBe(png);
    expect(sizes).toEqual([[536, 272]]);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:x');
  });

  it('rejects with EXPORT_FAILED when the canvas cannot', async () => {
    stubCanvas([]);
    const handle = chart({ value: [node('a')] });
    let failure: unknown;
    await act(async () => {
      failure = await handle.toBlob().catch((error: unknown) => error);
    });
    expect(failure).toBeInstanceOf(OrgChartError);
    expect((failure as OrgChartError).code).toBe('EXPORT_FAILED');
  });
});
