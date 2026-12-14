import { readFile } from "node:fs/promises";
import { DuckDBInstance } from "@duckdb/node-api";

export const folder = new URL("../../study/build-readiness/", import.meta.url);
export const readStudy = (name) => readFile(new URL(name, folder), "utf8");
export const fields = [
  "scenario",
  "build_id",
  "stock_units",
  "projected_units",
  "state",
  "attention_part",
];
export const tables = [
  "scenarios",
  "builds",
  "bom",
  "stock",
  "po_lines",
  "confirmations",
  "receipts",
];

export async function withLab(task) {
  const db = await DuckDBInstance.create(":memory:");
  const conn = await db.connect();
  try {
    await conn.run(await readStudy("fixtures.sql"));
    return await task(conn);
  } finally {
    conn.closeSync();
    db.closeSync();
  }
}

export async function rows(conn, sql) {
  const reader = await conn.runAndReadAll(sql);
  try {
    return reader.getRowObjectsJson();
  } finally {
    reader.closeSync();
  }
}

export async function inputs(conn) {
  const data = {};
  for (const table of tables)
    data[table] = await rows(conn, "FROM " + table + " ORDER BY ALL");
  return data;
}

export function hasQuery(source) {
  return source
    .split("\n")
    .some((line) => line.trim() && !line.trim().startsWith("--"));
}

const key = (row) => JSON.stringify([row.scenario, row.build_id]);
export function compare(expected, actual) {
  const byKey = new Map();
  for (const row of actual) {
    const id = key(row);
    const group = byKey.get(id) ?? [];
    group.push(row);
    byKey.set(id, group);
  }
  const checks = expected.map((want) => {
    const found = byKey.get(key(want)) ?? [];
    byKey.delete(key(want));
    const got = found[0] ?? null;
    const errors = [];
    if (!got) errors.push("missing row");
    else {
      if (found.length > 1) errors.push("duplicate rows");
      for (const field of fields.slice(2)) {
        // DuckDB serializes BIGINTs as strings. Accept exact integer counts.
        let value = got[field];
        if (
          ["stock_units", "projected_units"].includes(field) &&
          typeof value === "string" &&
          /^\d+$/.test(value)
        )
          value = Number(value);
        if (value !== want[field])
          errors.push(
            field +
              ": expected " +
              JSON.stringify(want[field]) +
              ", got " +
              JSON.stringify(got[field]),
          );
      }
    }
    return { expected: want, actual: got, errors };
  });
  for (const group of byKey.values())
    checks.push({
      expected: null,
      actual: group[0],
      errors: ["unexpected result key"],
    });
  return checks;
}

export function describeFailure(check) {
  const row = check.expected ?? check.actual;
  return row.scenario + " / " + row.build_id + " — " + check.errors.join(", ");
}

export async function makeReport(conn, student = undefined) {
  const data = await inputs(conn);
  const allExpected = JSON.parse(await readStudy("expected.json"));
  const buildKeys = new Set(data.builds.map(key));
  if (
    allExpected.length !== buildKeys.size ||
    new Set(allExpected.map(key)).size !== buildKeys.size ||
    allExpected.some((row) => !buildKeys.has(key(row)))
  )
    throw new Error("Answer key and build schedule disagree.");

  const exercise = student ?? (await readStudy("readiness.sql"));
  const personal = hasQuery(exercise);
  const sourceFile = personal ? "readiness.sql" : "worked-pair.sql";
  const source = personal ? exercise : await readStudy(sourceFile);
  const cases = data.scenarios.filter((s) => personal || s.cohort === "worked");
  const selected = new Set(cases.map((s) => s.scenario));
  const expected = allExpected.filter((r) => selected.has(r.scenario));
  const actual = await rows(conn, source);
  const checks = compare(expected, actual);
  const failures = checks.filter((c) => c.errors.length);
  if (failures.length)
    throw new Error(
      "Build-readiness check failed.\n" +
        failures.map(describeFailure).join("\n"),
    );
  return { data, cases, checks, source, sourceFile, personal };
}
