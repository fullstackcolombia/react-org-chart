/** Controlled or uncontrolled source of the chart data. */
import { useState } from 'react';
import type { OrgNode } from '../../core/types';

const EMPTY: never[] = [];

/** `value` wins; otherwise the `defaultValue` of the mount, replaced by `apply`. */
export function useOrgData<T>(value?: OrgNode<T>[], defaultValue?: OrgNode<T>[]) {
  const [own, apply] = useState(defaultValue);
  return { nodes: value ?? own ?? EMPTY, apply };
}
