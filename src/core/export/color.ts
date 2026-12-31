/** Colours come from data and host CSS, so they are untrusted text inside the SVG. */

const SAFE =
  /^(#[0-9a-f]{3,8}|[a-z]+|(rgba?|hsla?|hwb|lab|lch|oklab|oklch)\([0-9a-z.,%/\s+-]*\))$/i;

/** The value if it is a plain CSS colour that cannot break out of an attribute. */
export function safeColor(value: string | null | undefined): string | null {
  const trimmed = value?.trim() ?? '';
  return SAFE.test(trimmed) ? trimmed : null;
}
