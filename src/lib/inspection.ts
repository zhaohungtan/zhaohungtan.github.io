import sampleRegions from "../data/sample-regions.json";
import {
  describeDifference,
  readQuantity,
  sampleOrder,
  type Region,
  type ScanEvent,
} from "./receiving";

function el<T extends HTMLElement>(id: string): T {
  return document.getElementById(id) as T;
}
const slip = el<HTMLImageElement>("slip");
const upload = el<HTMLInputElement>("upload");
const scan = el<HTMLButtonElement>("scan");
const status = el("scan-status");
const mark = el("mark");
let live = false;
let file: File | null = null;
let preview = "";
let worker: Worker | null = null;
let busy = false;
let lines = sampleOrder.map((row) => ({ ...row }));
let regions: Region[] = sampleRegions;
let selected = 0;
const corrections = new Map<number, number>();

function stopWorker() {
  worker?.terminate();
  worker = null;
  setBusy(false);
}

function setBusy(value: boolean) {
  busy = value;
  scan.disabled = !file || busy;
  el("cancel").hidden = !busy;
}

function valueInput(value: number | null, label: string) {
  const input = document.createElement("input");
  input.type = "number";
  input.min = "0";
  input.step = "1";
  input.setAttribute("aria-label", label);
  input.value =
    value !== null && Number.isSafeInteger(value) ? String(value) : "";
  return input;
}

function resetImage() {
  if (preview) URL.revokeObjectURL(preview);
  preview = "";
  file = null;
  upload.value = "";
}

function selectEvidence(index: number, moveFocus = false) {
  selected = index;
  document
    .querySelectorAll<HTMLButtonElement>(".finding-button")
    .forEach((button, i) => {
      button.setAttribute("aria-pressed", String(i === selected));
      if (moveFocus && i === selected) button.focus();
    });
  const row = lines[selected];
  const region = row && readQuantity(row.part, regions).evidence;
  mark.hidden = !region;
  if (region) {
    const [x1, y1, x2, y2] = region.box;
    const left = Math.max(0, x1 - 0.009),
      top = Math.max(0, y1 - 0.009);
    Object.assign(mark.style, {
      left: left * 100 + "%",
      top: top * 100 + "%",
      width: (Math.min(1, x2 + 0.009) - left) * 100 + "%",
      height: (Math.min(1, y2 + 0.009) - top) * 100 + "%",
    });
  }
  el("selection").textContent =
    row && region ? "Source for " + row.part + " · “" + region.text + "”" : "";
}

function renderFindings() {
  const list = el("findings");
  list.replaceChildren();
  if (live && !regions.length && !corrections.size) {
    const note = document.createElement("p");
    note.textContent =
      "Read a slip to compare it with the order. You can enter a shipped quantity for a manual check.";
    list.append(note);
  }
  lines.forEach((line, index) => {
    const reading = readQuantity(line.part, regions);
    const manual = corrections.has(index);
    const duplicated =
      lines.filter(
        (other) =>
          other.part.trim().toUpperCase() === line.part.trim().toUpperCase(),
      ).length > 1;
    const shipped = corrections.get(index) ?? reading.quantity;
    const verdict = describeDifference(
      line.ordered,
      !line.part.trim() || duplicated ? null : shipped,
    );
    const row = document.createElement("div");
    row.className = "finding";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "finding-button";
    button.dataset.state =
      verdict === "Matches order"
        ? "match"
        : verdict === "Needs review"
          ? "review"
          : "difference";
    const label = document.createElement("span");
    label.textContent = line.part || "Unnamed part";
    const badge = document.createElement("b");
    badge.textContent = verdict;
    button.append(label, badge);
    button.onclick = () => {
      selectEvidence(index);
      if (!mark.hidden && matchMedia("(max-width: 50rem)").matches) {
        el("evidence").scrollIntoView({ block: "center" });
      }
    };
    const detail = document.createElement("p");
    detail.textContent =
      (Number.isSafeInteger(line.ordered) ? line.ordered : "—") +
      " ordered · " +
      (shipped ?? "—") +
      " shipped" +
      (manual ? " · manually entered" : "");
    const correction = document.createElement("details");
    const summary = document.createElement("summary");
    summary.textContent = "Correct shipped quantity";
    const input = valueInput(
      shipped,
      "Correct shipped quantity for " + line.part,
    );
    const apply = document.createElement("button");
    apply.className = "smallbutton";
    apply.textContent = "Apply";
    apply.onclick = () => {
      if (
        !input.value ||
        !input.reportValidity() ||
        !Number.isSafeInteger(input.valueAsNumber)
      )
        return;
      corrections.set(index, input.valueAsNumber);
      selected = index;
      renderFindings();
      selectEvidence(index, true);
    };
    correction.append(summary, input, apply);
    row.append(button, detail, correction);
    list.append(row);
  });
  selectEvidence(Math.min(selected, lines.length - 1));
}

function editOrder() {
  const section = el("order-inputs");
  section.replaceChildren();
  lines.forEach((line, i) => {
    const row = document.createElement("div");
    row.className = "order-line";
    const partLabel = document.createElement("label");
    partLabel.textContent = "Part number";
    const part = document.createElement("input");
    part.value = line.part;
    part.oninput = () => {
      line.part = part.value;
      corrections.delete(i);
      renderFindings();
    };
    partLabel.append(part);
    const qtyLabel = document.createElement("label");
    qtyLabel.textContent = "Ordered";
    const qty = valueInput(line.ordered, "Ordered quantity, line " + (i + 1));
    qty.oninput = () => {
      line.ordered = qty.valueAsNumber;
      renderFindings();
    };
    qtyLabel.append(qty);
    const remove = document.createElement("button");
    remove.textContent = "Remove";
    remove.className = "smallbutton";
    remove.disabled = lines.length === 1;
    remove.setAttribute("aria-label", "Remove order line " + (i + 1));
    remove.onclick = () => {
      lines.splice(i, 1);
      corrections.clear();
      editOrder();
      renderFindings();
    };
    row.append(partLabel, qtyLabel, remove);
    section.append(row);
  });
}

function mode(isLive: boolean) {
  stopWorker();
  resetImage();
  live = isLive;
  corrections.clear();
  selected = 0;
  lines = sampleOrder.map((row) => ({ ...row }));
  regions = live ? [] : sampleRegions;
  el("example-mode").setAttribute("aria-pressed", String(!live));
  el("live-mode").setAttribute("aria-pressed", String(live));
  el("live-form").hidden = el("order-editor").hidden = !live;
  el("document-image").hidden = live;
  el("empty-image").hidden = !live;
  if (!live) {
    slip.src = "/demo/packing-slip.png";
    slip.alt = "Synthetic Meridian Supply packing slip, PS-0187.";
  }
  el("doc-note").textContent = live
    ? "Your document · local processing"
    : "Synthetic document · precomputed Florence-2 reading";
  el("po-note").textContent = live
    ? "Enter the part numbers and quantities you expected."
    : "PO-1842 · compare the two line items";
  status.textContent = "";
  setBusy(false);
  editOrder();
  renderFindings();
}

el("example-mode").onclick = () => {
  if (live) mode(false);
};
el("live-mode").onclick = () => {
  if (!live) mode(true);
};
el("add-line").onclick = () => {
  lines.push({ part: "", ordered: 1 });
  editOrder();
  renderFindings();
  el("order-inputs")
    .querySelector<HTMLElement>(".order-line:last-child input")
    ?.focus();
};

upload.onchange = async () => {
  if (busy) stopWorker();
  const chosen = upload.files?.[0] ?? null;
  if (preview) URL.revokeObjectURL(preview);
  preview = "";
  file = null;
  regions = [];
  corrections.clear();
  el("document-image").hidden = true;
  el("empty-image").hidden = false;
  status.textContent = "";
  renderFindings();
  setBusy(false);
  if (!chosen) return;
  if (
    !["image/png", "image/jpeg"].includes(chosen.type) ||
    chosen.size > 12 * 1024 * 1024
  ) {
    status.textContent = "Choose a PNG or JPEG under 12 MB.";
    return;
  }
  const url = (preview = URL.createObjectURL(chosen));
  slip.src = url;
  slip.alt = "Your packing slip with the selected source region.";
  try {
    await slip.decode();
  } catch {
    if (preview === url)
      status.textContent =
        "This image could not be opened. Choose a readable PNG or JPEG.";
    return;
  }
  if (preview !== url) return;
  if (slip.naturalWidth * slip.naturalHeight > 32_000_000) {
    status.textContent = "Choose an image smaller than 32 megapixels.";
    return;
  }
  file = chosen;
  el("document-image").hidden = false;
  el("empty-image").hidden = true;
  setBusy(false);
};

function fail(message: string) {
  stopWorker();
  status.textContent = message;
}
scan.onclick = () => {
  if (!file || busy) return;
  setBusy(true);
  status.textContent = "Starting the local reader…";
  try {
    worker ??= new Worker(new URL("./scan.worker.ts", import.meta.url), {
      type: "module",
    });
    worker.onmessage = ({ data }: MessageEvent<ScanEvent>) => {
      if (data.type === "status") {
        status.textContent = data.message;
        return;
      }
      if (data.type === "error") {
        fail(data.message);
        return;
      }
      regions = data.regions;
      corrections.clear();
      setBusy(false);
      renderFindings();
      status.textContent = regions.length
        ? "Reading complete. Select a finding to inspect the source."
        : "No text was readable. Try a clearer image or enter a quantity manually.";
    };
    worker.onerror = () =>
      fail(
        "The reader could not start on this device. Retry or open the worked example.",
      );
    worker.postMessage(file);
  } catch {
    fail(
      "This browser could not start the local reader. The worked example is available.",
    );
  }
};
el("cancel").onclick = () => {
  stopWorker();
  status.textContent = "Reading canceled. You can retry with the same image.";
};
renderFindings();
