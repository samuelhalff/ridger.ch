/**
 * Column spans of the home services bento (lg: 6 columns). The first card is
 * the hero (2 columns x 2 rows); every other card spans 2 columns. The last
 * row is widened so that no row ever ends on an empty column, whatever the
 * number of core services.
 */
export const BENTO_COLUMNS = 6;

/** k cards in rows of 3 (2 columns each); a short last row is widened. */
function fillRows(k: number): string[] {
  const spans: string[] = [];
  for (let i = 0; i < Math.floor(k / 3) * 3; i += 1) spans.push("lg:col-span-2");
  if (k % 3 === 1) spans.push("lg:col-span-6");
  if (k % 3 === 2) spans.push("lg:col-span-3", "lg:col-span-3");
  return spans;
}

export function bentoSpans(count: number): string[] {
  if (count <= 0) return [];
  // Too few cards to sit beside a 2-row hero: the hero takes a full row.
  if (count < 5) return ["lg:col-span-6", ...fillRows(count - 1)];
  // Hero 2 columns x 2 rows, 2 cards beside it on each of its rows, then rows of 3.
  return ["lg:col-span-2 lg:row-span-2", ...Array(4).fill("lg:col-span-2"), ...fillRows(count - 5)];
}
