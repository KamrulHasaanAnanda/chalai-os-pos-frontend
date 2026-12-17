const KEEP = /\b(bbq|kfc)\b/gi;

/**
 * Menu names typed in capitals, shown in sentence case ("CHICKEN FRY" → "Chicken fry"). Display only. A name that
 * already has lower-case letters stays as typed, so deliberate capitals survive.
 */
export function toSentenceCase(name: string): string {
  if (/[a-z]/.test(name)) return name;
  return name
    .toLowerCase()
    .replace(/[a-z]/, (first) => first.toUpperCase())
    .replace(KEEP, (word) => word.toUpperCase());
}
