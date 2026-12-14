import { mkdir, rename, writeFile } from "node:fs/promises";
import {
  compare,
  describeFailure,
  hasQuery,
  inputs,
  makeReport,
  readStudy,
  rows,
  withLab,
} from "./lab.mjs";
const [command = "list", ...args] = process.argv.slice(2);

try {
  await withLab(async (conn) => {
    if (command === "build") {
      const report = await makeReport(conn);
      const dir = new URL("../../.generated/", import.meta.url);
      await mkdir(dir, { recursive: true });
      const temp = new URL("readiness-" + process.pid + ".json", dir);
      await writeFile(temp, JSON.stringify(report));
      await rename(temp, new URL("readiness.json", dir));
      console.log(
        report.checks.length +
          " build decisions verified using " +
          report.sourceFile,
      );
      return;
    }
    const cases = await rows(
      conn,
      "FROM scenarios ORDER BY CASE cohort WHEN 'worked' THEN 1 WHEN 'practice' THEN 2 ELSE 3 END, scenario",
    );
    if (command === "list") {
      console.table(
        cases.map(({ scenario, label, cohort }) => ({
          scenario,
          label,
          cohort,
        })),
      );
      console.log(
        "Inspect: npm run lab -- inspect late-balance\nPractice: npm run lab -- check split-delivery\nFinal: npm run lab -- check --all",
      );
      return;
    }
    if (command === "sql") {
      if (!args.length)
        throw new Error(
          'Pass a SQL query, for example: npm run lab -- sql "FROM builds"',
        );
      console.table(await rows(conn, args.join(" ")));
      return;
    }
    const selection = args[0];
    if (command === "inspect") {
      if (!cases.some((s) => s.scenario === selection))
        throw new Error("Choose a scenario from npm run lab -- list.");
      const data = await inputs(conn);
      for (const [table, source] of Object.entries(data)) {
        console.log(table);
        console.table(
          source.filter((r) => !r.scenario || r.scenario === selection),
        );
      }
      return;
    }
    if (command !== "check")
      throw new Error("Choose list, inspect, sql, check, or build.");
    const selectedCases = cases.filter(
      (s) =>
        selection === "--all" ||
        (selection === "--holdout"
          ? s.cohort === "holdout"
          : selection
            ? s.scenario === selection
            : s.cohort !== "holdout"),
    );
    if (!selectedCases.length)
      throw new Error("Unknown scenario. Use npm run lab -- list.");
    const source = await readStudy("readiness.sql");
    if (!hasQuery(source))
      throw new Error(
        "No personal query yet. Start in study/build-readiness/readiness.sql. The introductory example runs with npm run build.",
      );
    const all = await rows(conn, source);
    const selected = new Set(selectedCases.map((s) => s.scenario));
    const expected = JSON.parse(await readStudy("expected.json")).filter((r) =>
      selected.has(r.scenario),
    );
    const result = compare(
      expected,
      selection === "--all" ? all : all.filter((r) => selected.has(r.scenario)),
    );
    for (const check of result)
      console.log(
        check.errors.length
          ? "FAIL " + describeFailure(check)
          : "PASS " + check.actual.scenario + " / " + check.actual.build_id,
      );
    if (result.some((c) => c.errors.length)) process.exitCode = 1;
  });
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
