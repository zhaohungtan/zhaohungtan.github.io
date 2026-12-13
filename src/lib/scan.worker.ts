import {
  AutoProcessor,
  Florence2ForConditionalGeneration,
  RawImage,
  env,
  type Florence2Processor,
  type Tensor,
} from "@huggingface/transformers";
import wasmUrl from "../../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.asyncify.wasm?url";
import wasmFactoryUrl from "../../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.asyncify.mjs?url";
import { modelId, modelRevision, type ScanEvent } from "./receiving";

const send = (event: ScanEvent) => self.postMessage(event);
env.allowLocalModels = false;
const wasm = env.backends.onnx.wasm!;
wasm.numThreads = 1;
wasm.wasmPaths = {
  wasm: new URL(wasmUrl, self.location.href).href,
  mjs: new URL(wasmFactoryUrl, self.location.href).href,
};

async function initialize() {
  let lastMB = -1;
  const options = { revision: modelRevision };
  return Promise.all([
    Florence2ForConditionalGeneration.from_pretrained(modelId, {
      ...options,
      device: "wasm",
      dtype: "q8",
      progress_callback(info) {
        if (info.status !== "progress_total") return;
        const mb = Math.floor(info.loaded / 1e6);
        if (mb === lastMB) return;
        lastMB = mb;
        send({
          type: "status",
          message: "Loading model weights · " + mb + " MB of about 275 MB",
        });
      },
    }),
    AutoProcessor.from_pretrained(
      modelId,
      options,
    ) as Promise<Florence2Processor>,
  ]);
}

let ready: ReturnType<typeof initialize> | undefined;
self.onmessage = async ({ data }: MessageEvent<Blob>) => {
  try {
    send({
      type: "status",
      message:
        "Opening the local model. First use downloads the model weights…",
    });
    const [model, processor] = await (ready ??= initialize());
    send({
      type: "status",
      message: "Reading text and locating evidence on this device…",
    });
    const image = await RawImage.fromBlob(data);
    const task = "<OCR_WITH_REGION>";
    const inputs = await processor(image, task);
    const ids = (await model.generate({
      ...inputs,
      max_new_tokens: 400,
      num_beams: 1,
      do_sample: false,
    })) as Tensor;
    const decoded = processor.batch_decode(ids, {
      skip_special_tokens: false,
    })[0];
    const result = processor.post_process_generation(decoded, task, image.size)[
      task
    ];
    if (typeof result === "string") throw new Error("No region output");
    const regions = result.labels.map((text: string, i: number) => {
      const q: number[] = result.quad_boxes[i];
      const xs = [q[0], q[2], q[4], q[6]].map((x) => x / image.width);
      const ys = [q[1], q[3], q[5], q[7]].map((y) => y / image.height);
      return {
        text,
        box: [
          Math.min(...xs),
          Math.min(...ys),
          Math.max(...xs),
          Math.max(...ys),
        ],
      };
    });
    send({ type: "done", regions });
  } catch (error) {
    console.error(
      "On-device OCR failed",
      error instanceof Error ? error.message : "runtime error",
    );
    send({
      type: "error",
      message:
        "The local model could not finish. Check the connection and available memory, then retry or open the worked example.",
    });
  }
};
