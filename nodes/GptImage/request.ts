import type { IDataObject, IExecuteFunctions } from "n8n-workflow";
import { NodeOperationError } from "n8n-workflow";
import {
  callback,
  choice,
  integer,
  object,
  requiredText,
  imageUrls,
  publicUrl,
} from "./helpers";
import { gptImageModels } from "./models";
export function buildRequest(
  context: IExecuteFunctions,
  index: number,
): {
  endpoint: string;
  body: IDataObject;
  headers?: IDataObject;
  binaryEdit?: { imageFields: string[]; maskField?: string };
} {
  const get = (name: string, fallback?: unknown) =>
    context.getNodeParameter(name, index, fallback as IDataObject);
  const operation = String(get("operation"));
  const options = object(get("options", {}));

  const action = choice(operation, "Operation", ["generate", "edit"]);
  const model = choice(get("model"), "Model", gptImageModels);
  const is26 = /^gpt-image-2\.6-(flare|sunburst)(:(reverse|official))?$/.test(
    model,
  );
  const advancedQuality =
    /^gpt-image-2\.[56]-(flare|sunburst)(:(reverse|official))?$/.test(model);
  const outputFormat = options.outputFormat
    ? choice(options.outputFormat, "Output Format", [
        "png",
        "jpeg",
        "webp",
        "gif",
      ])
    : undefined;
  const gif = outputFormat === "gif";
  if (gif && !is26)
    throw new Error("GIF output requires a GPT Image 2.6 model");
  const prompt = requiredText(get("prompt"), "Prompt");
  if (prompt.length > 32000)
    throw new Error("Prompt must contain at most 32000 characters");
  const size = requiredText(get("size", "1024x1024"), "Size");
  if (size !== "auto") {
    if (!/^\d+x\d+$/.test(size))
      throw new Error("Size must be auto or WIDTHxHEIGHT");
    const [width, height] = size.split("x").map(Number);
    if (gif) {
      // GIF has a separate pixel budget; 512x512 is the public preview preset.
      if (!width || !height) throw new Error("GIF size must be positive");
    } else if (model.startsWith("gpt-image-2")) {
      if (
        width % 16 ||
        height % 16 ||
        Math.max(width, height) > 3840 ||
        width * height < 655360 ||
        width * height > 8294400 ||
        Math.max(width, height) / Math.min(width, height) > 3
      )
        throw new Error(
          "Size must use multiples of 16, at most 3840 per side, 655360–8294400 pixels and at most a 3:1 aspect ratio",
        );
    } else if (!["1024x1024", "1536x1024", "1024x1536"].includes(size))
      throw new Error("This model supports 1024x1024, 1536x1024 or 1024x1536");
  }
  const count = integer(get("count", 1), "Number of Images", 1, 10);
  const format = choice(get("responseFormat", "url"), "Response Format", [
    "url",
    "b64_json",
  ]);
  if (format === "b64_json" && count !== 1)
    throw new Error("Base64 JSON supports only one image per request");
  const quality = choice(get("quality", "auto"), "Quality", [
    "auto",
    "low",
    "medium",
    "high",
    "xhigh",
    "max",
  ]);
  if (["xhigh", "max"].includes(quality) && !advancedQuality)
    throw new Error(
      "xhigh and max quality require a GPT Image 2.5 or 2.6 model",
    );
  const body: IDataObject = {
    model,
    prompt,
    size,
    n: count,
    quality,
    response_format: format,
    async: true,
  };
  let binaryEdit: { imageFields: string[]; maskField?: string } | undefined;
  if (action === "edit") {
    const source = choice(get("imageSource", "url"), "Image Input", [
      "url",
      "binary",
    ]);
    if (source === "url") body.image = imageUrls(get("imageUrls"), 1, 16);
    else {
      const imageFields = requiredText(
        get("imageBinaryFields", "data"),
        "Image Binary Fields",
      )
        .split(/[,\n]/)
        .map((field) => field.trim())
        .filter(Boolean);
      if (!imageFields.length || imageFields.length > 16)
        throw new Error("Provide between 1 and 16 image binary fields");
      binaryEdit = { imageFields };
    }
  }
  if (options.maskBinaryField) {
    if (!binaryEdit)
      throw new Error("A mask binary field requires binary image input");
    if (options.markup)
      throw new Error("A mask cannot be combined with markup");
    if (gif) throw new Error("GIF cannot be combined with a mask");
    binaryEdit.maskField = requiredText(
      options.maskBinaryField,
      "Mask Binary Field",
    );
  }
  if (options.background)
    body.background = choice(options.background, "Background", [
      "auto",
      "opaque",
      "transparent",
    ]);
  if (outputFormat) body.output_format = outputFormat;
  if (gif && options.outputCompression !== undefined)
    throw new Error("GIF cannot be combined with output compression");
  if (options.outputCompression !== undefined)
    body.output_compression = integer(
      options.outputCompression,
      "Output Compression",
      0,
      100,
    );
  if (options.complexity) {
    if (!is26) throw new Error("Composition complexity requires GPT Image 2.6");
    body.complexity = choice(options.complexity, "Complexity", [
      "low",
      "medium",
      "high",
    ]);
  }
  for (const [source, target, label, min, max] of [
    ["frameCount", "frame_count", "GIF Frame Count", 2, 16],
    ["frameDurationMs", "frame_duration_ms", "GIF Frame Duration", 20, 655350],
  ] as const) {
    if (options[source] !== undefined) {
      if (!gif) throw new Error(`${label} requires GIF output`);
      body[target] = integer(options[source], label, min, max);
    }
  }
  if (options.markup) {
    if (action !== "edit" || !is26 || gif)
      throw new Error("Markup requires a static GPT Image 2.6 edit");
    let markup: unknown = options.markup;
    if (typeof markup === "string" && markup.trim().startsWith("{")) {
      try {
        markup = JSON.parse(markup);
      } catch {
        throw new NodeOperationError(
          context.getNode(),
          "Markup must be a URL or image_url object",
        );
      }
    }
    const obj = object(markup);
    if (typeof markup !== "string") {
      if (Object.keys(obj).length !== 1 || typeof obj.image_url !== "string")
        throw new Error("Markup object must contain only image_url");
      markup = obj.image_url;
    }
    const url = publicUrl(markup, "Markup", true);
    if (
      !url.startsWith("https://") &&
      !url.startsWith("data:image/png;base64,")
    )
      throw new Error("Markup must be an HTTPS URL or PNG data URL");
    body.markup =
      typeof options.markup === "string" &&
      options.markup.trim().startsWith("{")
        ? { image_url: url }
        : url;
  }
  if (action === "edit" && options.inputFidelity)
    body.input_fidelity = choice(options.inputFidelity, "Input Fidelity", [
      "high",
      "low",
    ]);
  callback(options, body);
  return {
    endpoint:
      action === "edit" ? "/openai/images/edits" : "/openai/images/generations",
    body,
    binaryEdit,
  };
}
