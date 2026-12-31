// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { OrgChart } from '../src';
import { node } from './helpers';

afterEach(cleanup);

const people = [
  { ...node('a'), name: 'Ana Pérez', title: 'CEO', tag: 'Board', image: '/ana.png' },
  node('b', 'a'),
];

describe('<OrgChart>', () => {
  it('draws one card per node and hides the lines from assistive technology', () => {
    const { container, getByText } = render(<OrgChart className="mine" defaultValue={people} />);
    expect(container.querySelector('.roc-root.mine')).not.toBeNull();
    expect(container.querySelectorAll('.roc-node')).toHaveLength(2);
    expect(container.querySelector('.roc-lines')?.getAttribute('aria-hidden')).toBe('true');
    expect(container.querySelectorAll('.roc-lines path')).toHaveLength(1);
    expect(getByText('CEO')).toBeTruthy();
    expect(getByText('Board')).toBeTruthy();
  });

  it('falls back to initials when the photo fails', () => {
    const { container, getByText } = render(<OrgChart value={people} />);
    fireEvent.error(container.querySelector('img')!);
    expect(container.querySelector('img')).toBeNull();
    expect(getByText('AP')).toBeTruthy();
  });

  it('passes the node state and declared size to custom cards', () => {
    const { container } = render(
      <OrgChart
        value={people}
        nodeSize={(n) => ({ width: n.id === 'a' ? 300 : 100, height: 40 })}
        renderNode={(n, state) => `${n.id}:${state.depth}:${state.descendantCount}`}
      />,
    );
    const [first, second] = container.querySelectorAll<HTMLElement>('.roc-node');
    expect(first?.textContent).toContain('a:0:1');
    expect(first?.style.width).toBe('300px');
    expect(second?.textContent).toBe('b:1:0');
  });

  it('reports each problem once for the same data, even with new arrays', () => {
    const onError = vi.fn();
    const bad = () => [node('a'), node('a'), node('b', 'ghost'), node('c', 'c')];
    const view = render(<OrgChart value={bad()} onError={onError} />, { wrapper: StrictMode });
    view.rerender(<OrgChart value={bad()} onError={(e) => onError(e)} />);
    expect(onError.mock.calls.map(([e]) => e.code)).toEqual([
      'DUPLICATE_ID',
      'MISSING_PARENT',
      'CYCLE',
    ]);
    expect(view.container.querySelectorAll('.roc-node')).toHaveLength(3);
  });
});
