# Build-readiness decision worksheet

Start with a pencil or enter your answers here. The site has a worked comparison you can use after making your first prediction.

## First session · 60 minutes

1. Spend 20 minutes on [SAP’s goods-receipt lesson](https://learning.sap.com/courses/executing-basic-erp-processes-with-sap-s-4hana/processing-a-goods-receipt-for-a-purchase-order). In your own words, explain what a supplier confirmation, packing slip, posted receipt, and stock snapshot each establish.
2. Spend 25 minutes on the three rows below. Friday’s plan is six assemblies at four brackets each. All other parts are available. Four more brackets can arrive on Monday for A and B.
3. Spend 15 minutes tracing your answers to the records with `npm run lab -- inspect late-balance`. Write down one question you would ask the planner.

| Case | Kits covered now | Kits by Friday | Next owner and action | Record supporting my answer |
| --- | --- | --- | --- | --- |
| A · 20 posted, zero spares | | | | |
| B · 20 posted, four usable spares | | | | |
| C · 24 posted, four held by Quality | | | | |

## Five practice decisions

Inspect the inputs for each case before running your query. For shared stock, complete one row for each build.

| Case | My calculation | My decision and owner | Evidence IDs | What would change my answer? |
| --- | --- | --- | --- | --- |
| quality-hold | | | | |
| split-delivery | | | | |
| duplicate-post | | | | |
| shared-supply | | | | |
| unclear-unit | | | | |

## Blind review

Use `inspect blind-a` and `inspect blind-b` before reading the answer key or running `check --holdout`. For each, write the limiting part, usable kits, projected kits, owner, and next action. After running the checks, explain any difference.

## Three-minute walkthrough

- **0:00–0:40.** Describe the planner’s decision and the Thursday cutoff.
- **0:40–1:20.** Compare the Friday shortage with the four-spares scenario. Point to the specific records that change the decision.
- **1:20–2:15.** Walk through your SQL and the test that caught your most interesting mistake.
- **2:15–3:00.** Explain the recommended action and when an operator should challenge it. State which work you personally completed.

## Mock interview

Start with: *The supplier shipped four fewer brackets than ordered. What else do you need to know before asking Purchasing to expedite?*

Then have an interviewer ask: *What stops a receipt from counting twice? Which date did you know on Thursday? Can two builds claim the same stock? How do you handle an unknown pack size?* Record the walkthrough after you can answer from the source records and your own query.
