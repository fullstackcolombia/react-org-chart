import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { OrgChart } from '../src';
import { node } from './helpers';

describe('server rendering', () => {
  it('renders without a DOM and without warnings', () => {
    expect(typeof window).toBe('undefined');
    const error = vi.spyOn(console, 'error');
    const html = renderToString(
      <OrgChart
        value={[node('a'), node('b', 'a'), node('c', 'b')]}
        defaultExpandedDepth={1}
        defaultSelectedId="b"
      />,
    );
    expect(html).toContain('roc-root');
    expect(html).toContain('<path');
    expect(html).toContain('aria-expanded="false"');
    expect(html).not.toContain('data-roc-id="c"');
    expect(error).not.toHaveBeenCalled();
  });
});

it('draws a bounded number of nodes before measuring', () => {
  const staff = Array.from({ length: 2000 }, (_, i) =>
    node(`${i}`, i ? `${Math.floor((i - 1) / 5)}` : null),
  );
  const html = renderToString(<OrgChart value={staff} toolbar={false} />);
  expect(html.match(/role="treeitem"/g)).toHaveLength(100);
  expect(html.match(/<path/g)).toHaveLength(99);
});
