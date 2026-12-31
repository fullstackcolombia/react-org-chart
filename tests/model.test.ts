// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { fromTree } from '../src';
import { getInitials } from '../src/core/initials';
import { buildIndex } from '../src/core/model';
import { moveNode } from '../src/core/move';
import { countDescendants, getPathToRoot, preorderIds } from '../src/core/tree';
import { node } from './helpers';

const codes = (nodes: ReturnType<typeof node>[]) => buildIndex(nodes).errors.map((e) => e.code);

describe('buildIndex', () => {
  it('accepts an empty list and several roots', () => {
    expect(buildIndex([]).roots).toEqual([]);
    expect(buildIndex([node('a'), node('b')]).roots).toEqual(['a', 'b']);
  });

  it('keeps the first of a repeated id', () => {
    const index = buildIndex([node('a'), { ...node('a'), name: 'second' }]);
    expect(index.byId.get('a')?.name).toBe('a');
    expect(index.errors.map((e) => e.code)).toEqual(['DUPLICATE_ID']);
  });

  it('turns an unknown parent into a root', () => {
    expect(buildIndex([node('a', 'ghost')]).roots).toEqual(['a']);
    expect(codes([node('a', 'ghost')])).toEqual(['MISSING_PARENT']);
  });

  it.each([
    [[node('a', 'a')]],
    [[node('a', 'b'), node('b', 'a')]],
    [[node('t', 'a'), node('a', 'c'), node('b', 'a'), node('c', 'b')]],
  ])('breaks a cycle without losing people', (nodes) => {
    const index = buildIndex(nodes);
    expect(index.roots).toHaveLength(1);
    expect(preorderIds(index)).toHaveLength(nodes.length);
    expect(codes(nodes)).toEqual(['CYCLE']);
  });
});

describe('traversals and moves', () => {
  const data = [node('a'), node('b', 'a'), node('c', 'b'), node('d', 'a')];
  const index = buildIndex(data);

  it('lists descendants and the path to the root', () => {
    expect(preorderIds(index)).toEqual(['a', 'b', 'c', 'd']);
    expect(getPathToRoot(index, 'c')).toEqual(['c', 'b', 'a']);
    expect(getPathToRoot(index, 'zz')).toEqual([]);
    expect(countDescendants(index).get('a')).toBe(3);
  });

  it('never creates a cycle', () => {
    expect(moveNode(data, 'a', 'c')).toBeNull();
    expect(moveNode(data, 'a', 'a')).toBeNull();
    expect(moveNode(data, 'b', 'a')).toBeNull();
    const result = moveNode(data, 'c', 'd');
    expect(result?.move).toMatchObject({ fromParentId: 'b', toParentId: 'd' });
    expect(result?.nodes[2]?.parentId).toBe('d');
    expect(data[2]?.parentId).toBe('b');
  });
});

describe('fromTree', () => {
  interface Item {
    key: string;
    team?: Item[];
  }
  const map = {
    node: (item: Item) => ({ id: item.key, name: item.key }),
    children: (item: Item) => item.team,
  };

  it('flattens parents first', () => {
    const nodes = fromTree([{ key: 'a', team: [{ key: 'b' }, { key: 'c' }] }], map);
    expect(nodes.map((n) => [n.id, n.parentId])).toEqual([
      ['a', null],
      ['b', 'a'],
      ['c', 'a'],
    ]);
  });

  it('terminates on self-referencing objects', () => {
    const item: Item = { key: 'a' };
    item.team = [item];
    expect(codes(fromTree([item], map))).toEqual(['DUPLICATE_ID']);
  });
});

it('builds initials', () => {
  expect(getInitials('  ana maría  pérez ')).toBe('AP');
  expect(getInitials('Zoe')).toBe('Z');
  expect(getInitials('')).toBe('');
});
