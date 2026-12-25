import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { BENTO_COLUMNS, bentoSpans } from "./bento";

const width = (span: string) => Number(/lg:col-span-(\d+)/.exec(span)?.[1] ?? 0);

/** Fills a 6-column grid in source order with the given spans (row-span 2 for the hero). */
function rows(spans: string[]): number[] {
  const used: number[] = [];
  let row = 0;
  let col = 0;
  for (const span of spans) {
    const w = width(span);
    const tall = span.includes("row-span-2");
    while ((used[row] ?? 0) + w > BENTO_COLUMNS) {
      row += 1;
      col = 0;
    }
    used[row] = (used[row] ?? 0) + w;
    if (tall) used[row + 1] = (used[row + 1] ?? 0) + w;
    col += w;
  }
  void col;
  return used;
}

test("services bento: no row ends on an empty column, for 1 to 20 cards", () => {
  for (let n = 1; n <= 20; n += 1) {
    const spans = bentoSpans(n);
    assert.equal(spans.length, n, `n=${n}`);
    for (const [i, used] of rows(spans).entries()) {
      assert.equal(used, BENTO_COLUMNS, `n=${n}, row ${i + 1}: ${used}/6 columns used (${spans.join(" | ")})`);
    }
  }
});

test("home services: one-column ledger, so no row can end on an empty column", () => {
  // DESIGN.md (25.12.2026): the bento grid became ruled rows; bentoSpans stays
  // tested above for any future grid, and the list itself has no column grid.
  const src = readFileSync(new URL("../../app/[locale]/home/components/services.tsx", import.meta.url), "utf8");
  assert.match(src, /<ul className=\{`ledger /);
  assert.doesNotMatch(src, /lg:col-span-|lg:grid-cols-6|lg:grid-cols-4/);
});
