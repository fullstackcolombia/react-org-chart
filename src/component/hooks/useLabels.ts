/** Texts of the chosen locale with the host's overrides. */
import { useMemo } from 'react';
import { LABELS, type Labels, type Locale, type Texts } from '../labels';

export function useLabels(locale: Locale = 'en', labels?: Partial<Labels>): Texts {
  return useMemo(() => ({ ...LABELS[locale], ...labels, locale }), [locale, labels]);
}
