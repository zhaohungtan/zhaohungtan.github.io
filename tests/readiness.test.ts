import test from "node:test";
import assert from "node:assert/strict";
import {
  compare,
  hasQuery,
  makeReport,
  rows,
  withLab,
} from "../scripts/build-readiness/lab.mjs";

test("the introductory SQL reproduces both outcomes from stock and BOM inputs", async () => {
  await withLab(async (conn) => {
    const report = await makeReport(conn, "-- exercise is still blank");
    assert.equal(report.sourceFile, "worked-pair.sql");
    assert.deepEqual(
      report.checks.map((c) => [
        c.actual.scenario,
        c.actual.stock_units,
        c.actual.projected_units,
        c.actual.state,
      ]),
      [
        ["late-balance", 5, 5, "short"],
        ["shelf-spares", 6, 6, "stock"],
      ],
    );
    await conn.run(
      "UPDATE stock SET gross=24 WHERE scenario='late-balance' AND part='HT-204'",
    );
    await assert.rejects(makeReport(conn, ""), /late-balance.*stock_units/);
  });
});

test("practice inputs expose duplicate receipts, split events, holds and future records", async () => {
  await withLab(async (conn) => {
    const [duplicate] = await rows(
      conn,
      "SELECT sum(quantity)::INT AS raw, count(DISTINCT event_id)::INT AS events FROM receipts WHERE scenario='duplicate-post'",
    );
    assert.deepEqual(duplicate, { raw: 24, events: 1 });
    const [split] = await rows(
      conn,
      "SELECT sum(quantity)::INT AS posted,count(*)::INT AS events FROM receipts WHERE scenario='split-delivery'",
    );
    assert.deepEqual(split, { posted: 20, events: 2 });
    const [records] = await rows(
      conn,
      "SELECT count(*)::INT AS future FROM receipts JOIN scenarios USING(scenario) WHERE posted_at>cutoff",
    );
    assert.equal(records.future, 1);
    assert.equal(
      (await rows(conn, "FROM confirmations WHERE uom='BOX'")).length,
      1,
    );
    assert.equal(
      (await rows(conn, "FROM builds WHERE scenario='shared-supply'")).length,
      2,
    );
    assert.equal((await rows(conn, "FROM stock WHERE held>0")).length, 1);
  });
});

test("a submitted query must cover every build before it replaces the public example", async () => {
  assert.equal(hasQuery("  -- comment\n\n"), false);
  await withLab(async (conn) => {
    await assert.rejects(
      makeReport(conn, "SELECT scenario,build_id FROM builds WHERE false"),
      /missing row/,
    );
    await assert.rejects(
      makeReport(conn, "SELECT missing_column FROM builds"),
      /missing_column/,
    );
  });
});

test("the grader rejects duplicate, missing, extra and incorrect decisions", () => {
  const row = {
    scenario: "test",
    build_id: "A",
    stock_units: 5,
    projected_units: null,
    state: "review",
    attention_part: "P",
  };
  assert.equal(compare([row], [row])[0].errors.length, 0);
  assert.ok(compare([row], [row, row])[0].errors.includes("duplicate rows"));
  assert.ok(
    compare([row], [{ ...row, build_id: "B" }]).every((c) => c.errors.length),
  );
  assert.ok(
    compare([row], [{ ...row, projected_units: 0, attention_part: null }])[0]
      .errors.length === 2,
  );
});
