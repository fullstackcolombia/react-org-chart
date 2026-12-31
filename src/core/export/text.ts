/** XML-safe text and ellipsis, without a DOM (OC-11). */

/** Width in pixels of a text; the browser injects a canvas-based one. */
export type MeasureText = (text: string, fontSize: number, fontWeight: number) => number;

/** Rough estimate, used when nothing can measure. */
export const approximateWidth: MeasureText = (text, fontSize, fontWeight) => {
  let units = 0;
  for (const char of text) units += char.codePointAt(0)! > 0x2e7f ? 1 : 0.55;
  return units * fontSize * (fontWeight >= 600 ? 1.06 : 1);
};

// Everything outside the XML 1.0 character range, lone surrogates included.
const INVALID_XML = /[^\t\n\r\u{20}-\u{D7FF}\u{E000}-\u{FFFD}\u{10000}-\u{10FFFF}]/gu;
const ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&apos;',
};

export const escapeXml = (text: string): string =>
  text.replace(INVALID_XML, '').replace(/[&<>"']/g, (char) => ENTITIES[char]!);

/** Splits into user-perceived characters, so an emoji is never cut in half. */
function graphemes(text: string): string[] {
  if (typeof Intl === 'undefined' || !Intl.Segmenter) return Array.from(text);
  return Array.from(new Intl.Segmenter().segment(text), (part) => part.segment);
}

/** `text` on one line, shortened with an ellipsis until it fits `maxWidth`. */
export function ellipsize(
  text: string,
  maxWidth: number,
  measure: (text: string) => number,
): string {
  const line = text.replace(/\s+/g, ' ').trim();
  if (measure(line) <= maxWidth) return line;
  const parts = graphemes(line);
  let [low, high] = [0, parts.length];
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (measure(`${parts.slice(0, middle).join('')}…`) <= maxWidth) low = middle;
    else high = middle - 1;
  }
  return low === 0 ? '' : `${parts.slice(0, low).join('').trimEnd()}…`;
}
