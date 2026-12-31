import type { OrgNode } from '../src';

export const node = (id: string, parentId: string | null = null): OrgNode => ({
  id,
  parentId,
  name: id,
});
