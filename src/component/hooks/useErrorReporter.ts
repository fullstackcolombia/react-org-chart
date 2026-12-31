/** Sends data problems to `onError` after render, once per distinct set of problems. */
import { useEffect, useRef } from 'react';
import type { OrgChartError } from '../../core/errors';

export function useErrorReporter(
  errors: OrgChartError[],
  onError: ((error: OrgChartError) => void) | undefined,
): void {
  // Compared by content, so a new array with the same data stays quiet.
  const reported = useRef('');
  useEffect(() => {
    if (!onError) return;
    const signature = JSON.stringify(errors.map((error) => [error.code, error.nodeId]));
    if (signature === reported.current) return;
    reported.current = signature;
    errors.forEach(onError);
  }, [errors, onError]);
}
