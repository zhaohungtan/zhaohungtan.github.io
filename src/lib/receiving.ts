export interface Region {
  text: string;
  box: number[];
}
export interface OrderLine {
  part: string;
  ordered: number;
}
export interface Reading {
  quantity: number | null;
  evidence?: Region;
}

export const sampleOrder: OrderLine[] = [
  { part: "HT-204", ordered: 24 },
  { part: "HT-108", ordered: 8 },
];
export const modelRevision = "e88a44eaf3791a35eae0c5a47b3dbcd36e67eb6f";
export const modelId = "onnx-community/Florence-2-base-ft";

function overlapsRow(a: Region, b: Region) {
  const overlap = Math.min(a.box[3], b.box[3]) - Math.max(a.box[1], b.box[1]);
  return overlap > 0.5 * Math.min(a.box[3] - a.box[1], b.box[3] - b.box[1]);
}

export function readQuantity(part: string, regions: Region[]): Reading {
  const sku = part.trim().toUpperCase();
  if (!sku) return { quantity: null };
  const matches = regions.filter((r) =>
    r.text.toUpperCase().split(/\s+/).includes(sku),
  );
  if (matches.length !== 1) return { quantity: null };
  const anchor = matches[0];
  // Ambiguous columns or repeated part numbers need a human check.
  const neighbors = regions.filter(
    (r) => r !== anchor && r.box[0] >= anchor.box[0] && overlapsRow(anchor, r),
  );
  // If the slip labels its shipped-quantity column, disregard numeric text
  // outside that column (for example an item size or a unit price).
  const headers = regions.filter(
    (r) =>
      /^(?:qty|quantity|shipped|qty shipped|shipped qty|quantity shipped)$/i.test(
        r.text.trim(),
      ) && r.box[3] <= anchor.box[1],
  );
  if (headers.length > 1) return { quantity: null, evidence: anchor };
  const header = headers[0];
  const candidates = [anchor, ...neighbors].flatMap<Reading>((r) => {
    if (
      header &&
      (r.box[2] < header.box[0] - 0.025 || r.box[0] > header.box[2] + 0.025)
    )
      return [];
    const tokens = r.text.trim().split(/\s+/);
    const numerals = tokens.filter(
      (t) => t.toUpperCase() !== sku && /^\d+$/.test(t),
    );
    if (!numerals.length) return [];
    const last = tokens.at(-1)!;
    if (
      numerals.length !== 1 ||
      (tokens.length > 1 && (r !== anchor || numerals[0] !== last))
    ) {
      return [{ quantity: null, evidence: r }];
    }
    return [{ quantity: Number(numerals[0]), evidence: r }];
  });
  if (
    candidates.length !== 1 ||
    !Number.isSafeInteger(candidates[0].quantity)
  ) {
    return { quantity: null, evidence: anchor };
  }
  return candidates[0];
}

export function describeDifference(
  ordered: number,
  shipped: number | null,
): string {
  if (
    !Number.isSafeInteger(ordered) ||
    ordered < 0 ||
    shipped === null ||
    !Number.isSafeInteger(shipped) ||
    shipped < 0
  )
    return "Needs review";
  const delta = shipped - ordered;
  if (delta === 0) return "Matches order";
  const units = Math.abs(delta);
  return (
    units +
    (units === 1 ? " unit " : " units ") +
    (delta < 0 ? "short" : "over")
  );
}

export type ScanEvent =
  | { type: "status"; message: string }
  | { type: "done"; regions: Region[] }
  | { type: "error"; message: string };
