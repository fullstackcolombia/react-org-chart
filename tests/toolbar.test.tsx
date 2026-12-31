// @vitest-environment jsdom
import { act, fireEvent, render } from '@testing-library/react';
import { createRef, StrictMode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { OrgChart, type OrgChartHandle, type OrgChartProps } from '../src';
import { card, people, status, useMeasurableDom, view } from './dom';

useMeasurableDom();

const setup = (props: Partial<OrgChartProps> = {}) => {
  const ref = createRef<OrgChartHandle>();
  render(<OrgChart ref={ref} value={people} {...props} />, { wrapper: StrictMode });
  return ref.current!;
};
const bar = () => document.querySelector<HTMLElement>('.roc-toolbar')!;
const button = (label: string) =>
  bar().querySelector<HTMLButtonElement>(`[aria-label="${label}"]`)!;
const input = () => bar().querySelector('input')!;
const count = () => bar().querySelector('.roc-count')?.textContent;
const zoom = () => bar().querySelector('.roc-zoom')!.textContent;

describe('toolbar', () => {
  it('is named, outside the tree and the gesture area, and optional', () => {
    setup({ locale: 'es' });
    expect(bar().getAttribute('aria-label')).toBe('Herramientas del organigrama');
    expect(bar().closest('[role="tree"], .roc-viewport')).toBeNull();
    for (const element of bar().querySelectorAll('button')) {
      expect(element.title).toBe(element.getAttribute('aria-label'));
    }
    document.body.innerHTML = '';
    setup({ toolbar: false });
    expect(bar()).toBeNull();
  });

  it('searches after a pause and walks the matches', () => {
    vi.useFakeTimers();
    setup();
    fireEvent.change(input(), { target: { value: 'o' } });
    expect(count()).toBeUndefined();
    act(() => void vi.advanceTimersByTime(300));
    // boss, José and ops.
    expect(count()).toBe('1 of 3');
    fireEvent.keyDown(input(), { key: 'Enter' });
    expect(count()).toBe('2 of 3');
    fireEvent.keyDown(input(), { key: 'Enter', shiftKey: true });
    fireEvent.keyDown(input(), { key: 'Enter', shiftKey: true });
    expect(count()).toBe('3 of 3');
    fireEvent.click(button('Next result'));
    expect(count()).toBe('1 of 3');
    fireEvent.keyDown(input(), { key: 'Escape' });
    expect(count()).toBeUndefined();
  });

  it('follows a search made through ref', () => {
    const handle = setup({ defaultCollapsedIds: ['boss'] });
    act(() => void handle.search('jose'));
    expect(input().value).toBe('jose');
    expect(count()).toBe('1 of 1');
    expect(card('dev')).not.toBeNull();
  });

  it('keeps the tree keys out of the search field', () => {
    setup({ editable: true });
    act(() => input().focus());
    const before = view();
    for (const key of ['m', 'i', '-', 'ArrowDown', ' ']) {
      expect(fireEvent.keyDown(input(), { key })).toBe(true);
    }
    expect(view()).toEqual(before);
    expect(status()).toBe('');
  });

  it('zooms, shows the percentage, folds and fits', () => {
    setup({ locale: 'es' });
    const fitted = view();
    expect(zoom()).toBe(new Intl.NumberFormat('es', { style: 'percent' }).format(fitted.scale));
    fireEvent.click(button('Acercar'));
    expect(view().scale).toBeCloseTo(fitted.scale * 1.25);
    fireEvent.click(button('Alejar'));
    fireEvent.click(button('Alejar'));
    expect(view().scale).toBeCloseTo(fitted.scale * 0.8);
    fireEvent.click(button('Plegar todo'));
    expect(card('lead')).toBeNull();
    fireEvent.click(button('Desplegar todo'));
    fireEvent.click(button('Ajustar a la pantalla'));
    expect(view()).toEqual(fitted);
  });

  it('downloads the SVG', async () => {
    URL.createObjectURL = vi.fn(() => 'blob:x');
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    setup();
    fireEvent.click(button('Download as SVG'));
    await vi.waitFor(() => expect(click).toHaveBeenCalled());
    expect((click.mock.contexts[0] as HTMLAnchorElement).download).toBe('org-chart.svg');
    await vi.waitFor(() => expect(URL.revokeObjectURL).toHaveBeenCalled(), { timeout: 2000 });
  });

  it('reports a failed export', async () => {
    URL.createObjectURL = vi.fn(() => {
      throw new Error('no');
    });
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const onError = vi.fn();
    setup({ onError });
    fireEvent.click(button('Download as PNG'));
    await vi.waitFor(() => expect(status()).toBe('The chart could not be exported'));
    expect(onError.mock.calls[0]![0].code).toBe('EXPORT_FAILED');
  });
});
