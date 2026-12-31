/** Accent- and case-insensitive search over name, title and tag (OC-07). */
import type { OrgIndex } from './model';
import { preorderIds } from './tree';

const normalize = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Ids, in preorder, of the nodes containing every word of `text`. Blank finds nothing. */
export function searchNodes(index: OrgIndex, text: string): string[] {
  const words = normalize(text).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  return preorderIds(index).filter((id) => {
    const { name, title, tag } = index.byId.get(id)!;
    const haystack = normalize([name, title, tag].filter(Boolean).join(' '));
    return words.every((word) => haystack.includes(word));
  });
}
