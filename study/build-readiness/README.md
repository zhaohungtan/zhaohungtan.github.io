# Which build is at risk?

An independent portfolio project using fictional records at a single assembly site. A buyer can show that a packing slip is four pieces short. A planner also needs to know whether stock, other components, and confirmed deliveries still cover the next build.

**Start with the [first-session worksheet](worksheet.md).** The [worked example](https://zhaohungtan.github.io/build-readiness.html) compares Friday’s order with 20 usable brackets against the same order with four additional spares at the same site. The SQL shown on each page calculates its result.

## Study and delivery schedule

Allow 4–6 hours a week. Harry owns the general SQL, the operational decisions, and the interview presentation. Codex supplied the synthetic data, introductory two-case example, grader, and site. The study cases imply no relationship with Everpure or measured client outcome.

| Week | Harry’s work | Work with Codex |
| --- | --- | --- |
| 1 | Learn the [goods receipt workflow](https://learning.sap.com/courses/executing-basic-erp-processes-with-sap-s-4hana/processing-a-goods-receipt-for-a-purchase-order). Fill out the worksheet and label five cases by hand. | Share your calculations and ask which assumptions to challenge. |
| 2 | Write [readiness.sql](readiness.sql). Check joins, the grain of each table, and [ordered windows in DuckDB](https://duckdb.org/docs/stable/sql/functions/window_functions). | Share one failing case and your query. Ask for the smallest counterexample and a review of your fix. |
| 3 | Review who should act on each result. Write the explanation in the worksheet and choose the order in which a planner should review the worklist. | Review the mobile and desktop planner view together and revise the proposed actions. |
| 4 | Predict both blind cases, run the full checks, record the three-minute walkthrough, and practice the mock interview. | Review the comparison and your attribution, then publish your verified query and presentation. |

## Run the lab

From the portfolio repository root, use Node 24 and run `npm ci`. DuckDB runs locally in memory. Each command starts with fresh synthetic inputs.

```sh
npm run lab -- list
npm run lab -- inspect split-delivery
npm run lab -- sql "SELECT * FROM receipts WHERE scenario = 'split-delivery'"
npm run lab -- check split-delivery
npm run lab -- check
npm run lab -- check --holdout
npm run lab -- check --all
```

Use `inspect` to make a prediction before opening the answer key. The default check grades the worked and practice sets. The holdout switch grades the two blind scenarios. The all-case check additionally rejects unexpected output keys. A mismatch reports the scenario, build, column, and expected and actual values. The comment-only starter gives a specific “No personal query yet” message.

`npm run dev` and `npm run build` generate the site results from SQL. With the starter untouched, the page shows the two verified results from [worked-pair.sql](worked-pair.sql). Once you add a query, the build checks every scheduled build and publishes the actual results and source only when they all match. Use the case-specific checks while developing. Restart the dev server after editing SQL to regenerate its input. Pushing a verified change to main triggers GitHub Pages.

## Data dictionary

[fixtures.sql](fixtures.sql) contains the source tables. A scenario is an isolated alternative history of one site. Parts and timestamps can repeat across scenarios. Join by scenario everywhere except the shared BOM.

| Table | Grain and important fields |
| --- | --- |
| `scenarios` | One planning cutoff per scenario. All timestamps use warehouse local time. |
| `builds` | One scheduled build per scenario and build ID. `units` counts finished assemblies. `need_by` is the deadline for material to be usable. |
| `bom` | One component per assembly and part. `per_unit` counts component pieces per finished assembly. EA means each. |
| `stock` | A timestamped snapshot per scenario and part. `gross` includes held pieces and posted receipts. Usable pieces equal gross less held. All scenarios supply a cutoff snapshot for each required part. |
| `po_lines` | One purchase-order line per scenario and line ID, with part, ordered quantity, and unit. |
| `confirmations` | One supplier acknowledgement version per line and recorded time. `confirmed` includes amounts already received; `eta` applies to the outstanding balance. |
| `receipts` | A source extract of warehouse postings. Repeated copies of the same event have the same event ID and quantity. Distinct receipt IDs can legitimately post the same quantity. |

## Decision contract

1. Freeze the inputs at the scenario cutoff. Use the latest visible stock snapshot per part and the latest visible acknowledgement per PO line. Deduplicate receipt events within scenario and PO line, then aggregate posted quantities. A packing slip documents a supplier’s claim. The warehouse snapshot establishes usable stock.
2. For each PO line in comparable units, outstanding confirmed supply is the positive remainder of the lesser of ordered and confirmed quantities after subtracting posted receipts. Held receipts still count as received. Include outstanding supply when its ETA falls between the cutoff and the build deadline, inclusive. A supplier delivery scheduled after a build cannot help that build.
3. Reserve component demand for earlier scheduled builds before later ones, ordered by `need_by, build_id`. Earlier builds reserve their full demand for each component. Calculate separate totals for stock-only and projected coverage. For each component, divide remaining pieces by pieces per unit, round down, clamp to zero, and cap at the build target. The limiting component determines complete kits.
4. Output one row per scheduled build. Use these columns in your SELECT:

| Column | Contract |
| --- | --- |
| `scenario`, `build_id` | Together identify one result. |
| `stock_units` | Complete kits from posted, usable stock after earlier reservations. Whole number. |
| `projected_units` | Complete kits by the deadline including reliable confirmed arrivals. Use SQL NULL when a relevant unknown pack size prevents a projection. |
| `state` | `stock` if stock covers the target. Otherwise `review` if a timely unknown conversion affects coverage, `inbound` if confirmed receipts cover the target by the deadline, or `short` if a deficit remains. |
| `attention_part` | NULL for stock-covered builds. Otherwise use the unknown part for review, the limiting projected part for a shortage, or the limiting stock part for a delivery-dependent build. Break ties by part number. |

Both stock and projected counts use the same build priority. Planned arrivals remain conditional. The fixture has no carton conversion for HT-204. Escalate the unit ambiguity to a person when it affects the build.

## Case-study draft and mock interview

**Problem.** A supplier’s short shipment can trigger unnecessary expediting if the planner overlooks usable stock. Conversely, a full receipt can mask a real shortage when Quality is holding some of the pieces.

**Method.** The planner view links the decision to its BOM, stock balance, supplier confirmation, receipt IDs, and need date. Open the expected-versus-actual comparison or the SQL beneath the worklist. The worked pair illustrates the decision. The personal exercise adds competing builds, partial receipts, replayed events, held stock, unit ambiguity, and information that arrived after the cutoff.

**Walkthrough.** Use the [three-minute outline and interviewer prompts](worksheet.md#three-minute-walkthrough). When your own query passes, describe one error you found, how you fixed it, and the result an operator would see. Report only the practice results that you can reproduce.
