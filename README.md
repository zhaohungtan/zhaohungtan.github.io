# Harry Tan’s portfolio

The [build-readiness study workspace](study/build-readiness/README.md) includes the first-session worksheet, synthetic ERP data, DuckDB query starter, grader, and walkthrough prompts.

The site is built with Astro and TypeScript and published to [GitHub Pages](https://zhaohungtan.github.io/). Use Node 24 and `npm ci`, then `npm run dev` for a local preview. Run `npm run check`, `npm test`, and `npm run build` before publishing. GitHub Actions deploys the resulting `dist/` directory on pushes to `main`.

The receiving demo opens with a synthetic packing slip and saved output from Florence-2’s region-based OCR. Live mode loads the pinned quantized model from Hugging Face on demand and runs it in a browser worker. The purchase order and image stay in the browser. Compare results by running the reader on the included sample PNG.
