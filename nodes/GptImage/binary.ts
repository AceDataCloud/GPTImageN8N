import { randomUUID } from "node:crypto";
import type { IDataObject, IExecuteFunctions } from "n8n-workflow";
import { object } from "./helpers";

// Current image-router and image-worker source cap a whole request at 45 MiB;
// the image worker also rejects a file when it reaches 40 MiB. Count the
// actual multipart encoding, not only the raw binary fields.
const MAX_MULTIPART_BYTES = 45 * 1024 * 1024;
const MAX_IMAGE_BYTES = 40 * 1024 * 1024 - 1;
const imageTypes: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

async function binaryPart(
  context: IExecuteFunctions,
  index: number,
  fieldName: string,
  isMask: boolean,
): Promise<{ bytes: Buffer; mime: string; extension: string }> {
  const metadata = context.helpers.assertBinaryData(index, fieldName);
  let mime = (metadata.mimeType ?? "").split(";")[0].toLowerCase();
  if (mime === "image/jpg") mime = "image/jpeg";
  if (!mime || mime === "application/octet-stream") {
    const extension = (metadata.fileName ?? "").split(".").pop()?.toLowerCase();
    mime =
      extension === "png"
        ? "image/png"
        : extension === "jpg" || extension === "jpeg"
          ? "image/jpeg"
          : extension === "webp"
            ? "image/webp"
            : mime;
  }
  if (!imageTypes[mime] || (isMask && mime !== "image/png"))
    throw new Error(
      isMask
        ? "Mask must be a PNG binary field"
        : "Image binary fields must contain PNG, JPEG or WebP images",
    );
  const bytes = await context.helpers.getBinaryDataBuffer(index, fieldName);
  if (isMask && bytes.length > 4 * 1024 * 1024)
    throw new Error("Mask must not exceed 4 MiB");
  if (!isMask && bytes.length > MAX_IMAGE_BYTES)
    throw new Error(
      "Each image must be smaller than 40 MiB; reduce its size or use an image URL for an edit without a mask",
    );
  return { bytes, mime, extension: imageTypes[mime] };
}

export async function binaryEditBody(
  context: IExecuteFunctions,
  index: number,
  body: IDataObject,
  binaryEdit: { imageFields: string[]; maskField?: string },
): Promise<{ body: Buffer; headers: IDataObject }> {
  const boundary = `n8n-gpt-image-${randomUUID()}`;
  const chunks: Buffer[] = [];
  let total = 0;
  const append = (value: string | Buffer) => {
    const chunk =
      typeof value === "string" ? Buffer.from(value, "utf8") : value;
    total += chunk.length;
    if (total > MAX_MULTIPART_BYTES)
      throw new Error(
        "The complete image upload must not exceed 45 MiB; reduce its size or use image URLs for an edit without a mask",
      );
    chunks.push(chunk);
  };
  const field = (name: string, value: string) => {
    append(
      `--${boundary}\r\nContent-Disposition: form-data; name="${name}"\r\n\r\n`,
    );
    append(value);
    append("\r\n");
  };
  const file = (
    name: string,
    filename: string,
    mime: string,
    bytes: Buffer,
  ) => {
    append(
      `--${boundary}\r\nContent-Disposition: form-data; name="${name}"; filename="${filename}"\r\nContent-Type: ${mime}\r\n\r\n`,
    );
    append(bytes);
    append("\r\n");
  };

  for (const [key, raw] of Object.entries(body)) {
    if (raw === undefined || raw === null) continue;
    const value =
      key === "markup" && typeof raw === "object" ? object(raw).image_url : raw;
    if (
      key === "markup" &&
      typeof value === "string" &&
      value.startsWith("data:image/png;base64,")
    ) {
      const bytes = Buffer.from(
        value.slice("data:image/png;base64,".length),
        "base64",
      );
      if (bytes.length > MAX_IMAGE_BYTES)
        throw new Error("Markup must be smaller than 40 MiB");
      file("markup", "markup.png", "image/png", bytes);
    } else if (["string", "number", "boolean"].includes(typeof value)) {
      field(key, String(value));
    } else {
      throw new Error(`Unsupported multipart field: ${key}`);
    }
  }
  for (let position = 0; position < binaryEdit.imageFields.length; position++) {
    const part = await binaryPart(
      context,
      index,
      binaryEdit.imageFields[position],
      false,
    );
    file(
      "image[]",
      `image-${position + 1}.${part.extension}`,
      part.mime,
      part.bytes,
    );
  }
  if (binaryEdit.maskField) {
    const part = await binaryPart(context, index, binaryEdit.maskField, true);
    file("mask", "mask.png", part.mime, part.bytes);
  }
  append(`--${boundary}--\r\n`);
  return {
    body: Buffer.concat(chunks, total),
    headers: { "Content-Type": `multipart/form-data; boundary=${boundary}` },
  };
}
