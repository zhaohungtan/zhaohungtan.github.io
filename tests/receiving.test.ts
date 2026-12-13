import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  readQuantity,
  sampleOrder,
  describeDifference,
} from "../src/lib/receiving.ts";

const regions = JSON.parse(
  readFileSync(
    new URL("../src/data/sample-regions.json", import.meta.url),
    "utf8",
  ),
);
test("the actual sample highlights the shipped quantity of the short item", () => {
  const [short, matched] = sampleOrder.map((line) =>
    readQuantity(line.part, regions),
  );
  assert.equal(short.quantity, 20);
  assert.equal(short.evidence?.text, "20");
  assert.equal(describeDifference(24, short.quantity), "4 units short");
  assert.equal(describeDifference(8, matched.quantity), "Matches order");
});
test("missing or repeated quantities require manual review", () => {
  const anchor = { text: "ABC-25", box: [0.1, 0.1, 0.25, 0.2] };
  const qty = { text: "4", box: [0.6, 0.1, 0.7, 0.2] };
  assert.equal(readQuantity("ABC-2", [anchor, qty]).quantity, null);
  assert.equal(readQuantity("abc-25", [anchor]).quantity, null);
  assert.equal(
    readQuantity("abc-25", [anchor, qty, { ...qty, text: "2" }]).quantity,
    null,
  );
  assert.equal(readQuantity("abc-25", [anchor, qty, anchor]).quantity, null);
  assert.equal(
    readQuantity("abc-25", [anchor, { ...qty, box: [0.6, 0.3, 0.7, 0.4] }])
      .quantity,
    null,
  );
});
test("handles a single combined OCR line and zero units", () => {
  const combined = { text: "ABC-25 bracket 0", box: [0.1, 0.1, 0.9, 0.2] };
  assert.equal(readQuantity("abc-25", [combined]).quantity, 0);
  assert.equal(describeDifference(1, 0), "1 unit short");
  assert.equal(describeDifference(5, 7), "2 units over");
  assert.equal(describeDifference(NaN, 0), "Needs review");
  assert.equal(describeDifference(5, null), "Needs review");
});
test("a dimension cannot stand in for a missing shipped quantity", () => {
  const fields = [
    { text: "QTY", box: [0.86, 0.31, 0.94, 0.34] },
    { text: "PART-6", box: [0.08, 0.4, 0.2, 0.45] },
    { text: "12", box: [0.48, 0.4, 0.51, 0.45] },
  ];
  assert.equal(readQuantity("PART-6", fields).quantity, null);
  assert.equal(
    readQuantity("PART-6", [
      ...fields,
      { text: "4", box: [0.9, 0.4, 0.93, 0.45] },
    ]).quantity,
    4,
  );
});
