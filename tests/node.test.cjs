const { test } = require("node:test");
const assert = require("node:assert/strict");
const { NodeHelpers } = require("n8n-workflow");
const { GptImage } = require("../dist/nodes/GptImage/GptImage.node.js");
const { taskResult } = require("../dist/nodes/GptImage/helpers.js");
const {
  AceDataGptImageApi,
} = require("../dist/credentials/AceDataGptImageApi.credentials.js");
function context(
  parameters,
  responses,
  { count = 1, continueOnFail = false, binary = {} } = {},
) {
  const calls = [];
  let next = 0;
  return {
    calls,
    getInputData: () => Array.from({ length: count }, () => ({ json: {} })),
    getNode: () => ({
      name: "Test GptImage",
      type: "@acedatacloud/n8n-nodes-gpt-image.gptImage",
      typeVersion: 1,
      position: [0, 0],
      parameters: {},
    }),
    getNodeParameter: (name, index, fallback) => {
      const p = Array.isArray(parameters) ? parameters[index] : parameters;
      return name in p ? p[name] : fallback;
    },
    continueOnFail: () => continueOnFail,
    helpers: {
      assertBinaryData: (_index, name) => {
        if (!binary[name]) throw new Error(`Missing binary field: ${name}`);
        return binary[name];
      },
      getBinaryDataBuffer: async (_index, name) => binary[name].bytes,
      httpRequestWithAuthentication: async (credential, request) => {
        calls.push({ credential, ...request });
        const response = responses[next++];
        if (response instanceof Error) throw response;
        return response;
      },
      returnJsonArray: (data) => data.map((json) => ({ json })),
      constructExecutionMetaData: (data, meta) =>
        data.map((item) => ({ ...item, pairedItem: meta.itemData })),
    },
  };
}

const node = new GptImage();
const create = {
  resource: "image",
  operation: "generate",
  prompt:
    "A clean editorial product image of a white ceramic mug on a blue tabletop",
  model: "gpt-image-2",
  count: 1,
  size: "1024x1024",
  quality: "auto",
  responseFormat: "url",
  simplify: true,
};

test("generation submits once asynchronously, keeps model selection and input pairing", async () => {
  const ctx = context(create, [{ task_id: "new-task", trace_id: "trace" }]);
  const [items] = await node.execute.call(ctx);
  assert.equal(ctx.calls.length, 1);
  assert.equal(
    ctx.calls[0].url,
    "https://api.acedata.cloud/openai/images/generations",
  );
  assert.equal(ctx.calls[0].credential, "aceDataGptImageApi");
  assert.equal(ctx.calls[0].body.async, true);
  assert.equal(
    ctx.calls[0].body.model ?? ctx.calls[0].headers.model,
    create.model,
  );
  assert.deepEqual(items[0].json, {
    taskId: "new-task",
    status: "submitted",
    finished: false,
    successful: null,
    traceId: "trace",
  });
  assert.deepEqual(items[0].pairedItem, { item: 0 });
});
test("credential is masked and tested with a query-only empty batch", () => {
  const c = new AceDataGptImageApi();
  assert.equal(c.properties[0].typeOptions.password, true);
  assert.match(c.authenticate.properties.headers.Authorization, /Bearer/);
  assert.equal(c.test.request.url, "/openai/tasks");
  assert.deepEqual(c.test.request.body, { action: "retrieve_batch", ids: [] });
});

test("task states distinguish acknowledgment, processing, success and failure", () => {
  assert.equal(taskResult({ id: "a", success: true }).finished, false);
  assert.equal(taskResult({ id: "a", response: { data: [] } }).finished, false);
  assert.equal(
    taskResult({
      id: "a",
      finished_at: 1,
      response: { success: true, data: [{ url: "https://example.com/a.png" }] },
    }).status,
    "succeeded",
  );
  assert.equal(
    taskResult({
      id: "a",
      state: "succeeded",
      response: { success: false, error: { code: "rejected" } },
    }).status,
    "failed",
  );
  const missingImage = taskResult({
    id: "a",
    finished_at: 1,
    response: {
      success: true,
      data: [],
      cost: { amount: 1, currency: "credit" },
    },
  });
  assert.equal(missingImage.status, "failed");
  assert.equal(missingImage.error.code, "missing_image");
  assert.equal(missingImage.cost.amount, 1);
});
test("query emits failed task data instead of treating it as a successful generation", async () => {
  const ctx = context(
    { resource: "task", operation: "get", taskId: "a", simplify: true },
    [{ id: "a", error: { code: "content_moderation", message: "Rejected" } }],
  );
  const [items] = await node.execute.call(ctx);
  assert.equal(items[0].json.successful, false);
  assert.equal(items[0].json.error.code, "content_moderation");
});
test("batch query emits separate items and preserves item links", async () => {
  const ctx = context(
    { resource: "task", operation: "getMany", taskIds: "a, b", simplify: true },
    [
      {
        items: [
          { id: "a" },
          { id: "b", response: { success: true, data: [] } },
        ],
      },
    ],
  );
  const [items] = await node.execute.call(ctx);
  assert.deepEqual(ctx.calls[0].body, {
    action: "retrieve_batch",
    ids: ["a", "b"],
  });
  assert.equal(items.length, 2);
  assert.deepEqual(items[1].pairedItem, { item: 0 });
});
test("trace lookup recovers the original task ID and media with one read-only request", async () => {
  const image = "https://example.com/original.png";
  const ctx = context(
    { resource: "task", operation: "getByTrace", traceId: " original-trace " },
    [
      {
        id: "original-task",
        trace_id: "original-trace",
        finished_at: 1,
        response: { success: true, data: [{ url: image }] },
      },
    ],
  );
  const [items] = await node.execute.call(ctx);
  assert.equal(ctx.calls.length, 1);
  assert.equal(ctx.calls[0].url, "https://api.acedata.cloud/openai/tasks");
  assert.deepEqual(ctx.calls[0].body, {
    action: "retrieve",
    trace_id: "original-trace",
  });
  assert.equal(items[0].json.taskId, "original-task");
  assert.equal(items[0].json.traceId, "original-trace");
  assert.equal(items[0].json.status, "succeeded");
  assert.deepEqual(items[0].json.data, [{ url: image }]);
});
test("trace batch keeps matching task records and terminal failures", async () => {
  const ctx = context(
    {
      resource: "task",
      operation: "getManyByTrace",
      traceIds: "pending-trace, missing-trace\n failed-trace",
    },
    [
      {
        items: [
          { id: "pending-task", trace_id: "pending-trace" },
          {
            id: "failed-task",
            trace_id: "failed-trace",
            response: { success: false, error: { code: "rejected" } },
          },
        ],
      },
    ],
  );
  const [items] = await node.execute.call(ctx);
  assert.equal(ctx.calls.length, 1);
  assert.deepEqual(ctx.calls[0].body, {
    action: "retrieve_batch",
    trace_ids: ["pending-trace", "missing-trace", "failed-trace"],
  });
  assert.deepEqual(
    items.map((item) => item.json.taskId),
    ["pending-task", "failed-task"],
  );
  assert.deepEqual(
    items.map((item) => item.json.status),
    ["processing", "failed"],
  );
  assert.deepEqual(items[1].pairedItem, { item: 0 });
});
test("trace lookup validates input before sending a task request", async () => {
  const invalidParameters = [
    { operation: "getByTrace", traceId: " " },
    { operation: "getManyByTrace", traceIds: ",\n," },
    {
      operation: "getManyByTrace",
      traceIds: Array(51).fill("trace").join(","),
    },
  ];
  for (const parameters of invalidParameters) {
    const ctx = context({ resource: "task", ...parameters }, []);
    await assert.rejects(node.execute.call(ctx), /trace id/i);
    assert.equal(ctx.calls.length, 0);
  }
});
test("empty or excessive batch IDs and missing tasks fail clearly", async () => {
  for (const taskIds of ["", Array(51).fill("id").join(",")]) {
    const ctx = context(
      { resource: "task", operation: "getMany", taskIds },
      [],
    );
    await assert.rejects(node.execute.call(ctx));
    assert.equal(ctx.calls.length, 0);
  }
  await assert.rejects(
    node.execute.call(
      context({ resource: "task", operation: "get", taskId: "missing" }, [{}]),
    ),
    /not found/i,
  );
});
test("continue-on-fail preserves later inputs without retrying paid requests", async () => {
  const ctx = context(
    [create, create],
    [new Error("429 rate limit"), { task_id: "second" }],
    { count: 2, continueOnFail: true },
  );
  const [items] = await node.execute.call(ctx);
  assert.equal(ctx.calls.length, 2);
  assert.match(items[0].json.error, /429/);
  assert.equal(items[1].json.taskId, "second");
  assert.deepEqual(items[1].pairedItem, { item: 1 });
});
test("malformed acknowledgments and API errors fail", async () => {
  await assert.rejects(
    node.execute.call(context(create, [{ success: true }])),
    /task ID/i,
  );
  await assert.rejects(
    node.execute.call(
      context(create, [
        { success: false, error: { message: "Invalid request" } },
      ]),
    ),
    /Invalid request/i,
  );
});
test("raw task output remains unchanged", async () => {
  const raw = {
    id: "a",
    finished_at: 1,
    response: { success: true, data: [] },
    request: { prompt: "original" },
  };
  const [items] = await node.execute.call(
    context(
      { resource: "task", operation: "get", taskId: "a", simplify: false },
      [raw],
    ),
  );
  assert.deepEqual(items[0].json, raw);
});
test("the bounded polling workflow cannot submit Create again", () => {
  const w = require("../examples/generate-and-wait.json");
  const queue = ["Get Task"];
  const seen = new Set();
  while (queue.length) {
    const name = queue.shift();
    if (seen.has(name)) continue;
    seen.add(name);
    for (const branch of w.connections[name]?.main ?? [])
      for (const edge of branch) queue.push(edge.node);
  }
  assert.equal(seen.has("Create"), false);
  assert.equal(seen.has("Stop Waiting"), true);
  assert.equal(seen.has("Generation Failed"), true);
  assert.equal(w.nodes.find((n) => n.name === "Create").retryOnFail, false);
  assert.equal(JSON.stringify(w).includes("apiToken"), false);
});

test("URL editing uses the edit endpoint and preserves up to 16 references", async () => {
  const ctx = context(
    {
      ...create,
      operation: "edit",
      imageUrls: "https://example.com/a.png\nhttps://example.com/b.png",
      options: { inputFidelity: "high", background: "transparent" },
    },
    [{ task_id: "edit" }],
  );
  await node.execute.call(ctx);
  assert.equal(
    ctx.calls[0].url,
    "https://api.acedata.cloud/openai/images/edits",
  );
  assert.deepEqual(ctx.calls[0].body.image, [
    "https://example.com/a.png",
    "https://example.com/b.png",
  ]);
  assert.equal(ctx.calls[0].body.input_fidelity, "high");
});
test("binary editing sends the original image fields and mask as multipart with one async request", async () => {
  const image = Buffer.from("first image fixture");
  const second = Buffer.from("second image fixture");
  const mask = Buffer.from("mask fixture");
  const ctx = context(
    {
      ...create,
      operation: "edit",
      imageSource: "binary",
      imageBinaryFields: "data, reference",
      model: "gpt-image-2.6-flare",
      options: {
        maskBinaryField: "mask",
        outputFormat: "png",
        callbackUrl: "https://example.com/callback",
      },
    },
    [{ task_id: "edit", trace_id: "trace" }],
    {
      binary: {
        data: { mimeType: "image/png", bytes: image },
        reference: {
          mimeType: "application/octet-stream",
          fileName: "reference.webp",
          bytes: second,
        },
        mask: { mimeType: "image/png", bytes: mask },
      },
    },
  );
  const [items] = await node.execute.call(ctx);
  assert.equal(ctx.calls.length, 1);
  assert.equal(
    ctx.calls[0].url,
    "https://api.acedata.cloud/openai/images/edits",
  );
  assert.ok(Buffer.isBuffer(ctx.calls[0].body));
  const form = await new Request("https://example.com", {
    method: "POST",
    headers: ctx.calls[0].headers,
    body: ctx.calls[0].body,
  }).formData();
  assert.equal(form.get("model"), "gpt-image-2.6-flare");
  assert.equal(form.get("async"), "true");
  assert.equal(form.get("n"), "1");
  assert.equal(form.get("callback_url"), "https://example.com/callback");
  const images = form.getAll("image[]");
  assert.equal(images.length, 2);
  assert.equal(images[0].type, "image/png");
  assert.equal(images[1].type, "image/webp");
  assert.deepEqual(Buffer.from(await images[0].arrayBuffer()), image);
  assert.deepEqual(Buffer.from(await images[1].arrayBuffer()), second);
  assert.deepEqual(Buffer.from(await form.get("mask").arrayBuffer()), mask);
  assert.equal(items[0].json.taskId, "edit");
  assert.deepEqual(items[0].pairedItem, { item: 0 });
});

test("binary editing preserves supported markup forms", async () => {
  const binary = {
    data: { mimeType: "image/png", bytes: Buffer.from("reference") },
  };
  for (const [markup, expected] of [
    ["https://example.com/overlay.png", "https://example.com/overlay.png"],
    [
      '{"image_url":"https://example.com/overlay.png"}',
      "https://example.com/overlay.png",
    ],
    ["data:image/png;base64,cG5n", "png"],
  ]) {
    const ctx = context(
      {
        ...create,
        operation: "edit",
        imageSource: "binary",
        model: "gpt-image-2.6-flare",
        options: { markup },
      },
      [{ task_id: "edit" }],
      { binary },
    );
    await node.execute.call(ctx);
    const form = await new Request("https://example.com", {
      method: "POST",
      headers: ctx.calls[0].headers,
      body: ctx.calls[0].body,
    }).formData();
    const result = form.get("markup");
    assert.equal(
      typeof result === "string"
        ? result
        : Buffer.from(await result.arrayBuffer()).toString(),
      expected,
    );
  }
});

test("binary input errors stop before any API request", async () => {
  const binary = {
    data: { mimeType: "image/png", bytes: Buffer.from("image") },
    notImage: { mimeType: "text/plain", bytes: Buffer.from("text") },
    tooLargeMask: {
      mimeType: "image/png",
      bytes: Buffer.alloc(4 * 1024 * 1024 + 1),
    },
  };
  const invalid = [
    { imageBinaryFields: Array(17).fill("data").join(",") },
    { imageBinaryFields: "missing" },
    { imageBinaryFields: "notImage" },
    { options: { maskBinaryField: "tooLargeMask" } },
    {
      model: "gpt-image-2.6-flare",
      options: { maskBinaryField: "data", markup: "https://example.com/m.png" },
    },
    {
      model: "gpt-image-2.6-flare",
      options: { maskBinaryField: "data", outputFormat: "gif" },
    },
  ];
  for (const parameters of invalid) {
    const ctx = context(
      { ...create, operation: "edit", imageSource: "binary", ...parameters },
      [],
      { binary },
    );
    await assert.rejects(node.execute.call(ctx));
    assert.equal(ctx.calls.length, 0);
  }
  const urlMask = context(
    {
      ...create,
      operation: "edit",
      imageUrls: "https://example.com/a.png",
      options: { maskBinaryField: "data" },
    },
    [],
    { binary },
  );
  await assert.rejects(node.execute.call(urlMask), /binary image input/);
  assert.equal(urlMask.calls.length, 0);
});

test("legacy URL inputs remain visible with the new default input choice", () => {
  const parameters = NodeHelpers.getNodeParameters(
    node.description.properties,
    {
      resource: "image",
      operation: "edit",
      imageUrls: "https://example.com/a.png",
    },
    true,
    false,
    { typeVersion: 1 },
    node.description,
  );
  assert.equal(parameters.imageSource, "url");
  assert.equal(parameters.imageUrls, "https://example.com/a.png");
});

test("binary file size boundary is enforced before submission", async () => {
  const params = { ...create, operation: "edit", imageSource: "binary" };
  const atLimit = Buffer.alloc(40 * 1024 * 1024);
  const accepted = context(params, [{ task_id: "ok" }], {
    binary: {
      data: { mimeType: "image/png", bytes: atLimit.subarray(0, -1) },
    },
  });
  await node.execute.call(accepted);
  assert.equal(accepted.calls.length, 1);
  const rejected = context(params, [], {
    binary: {
      data: { mimeType: "image/png", bytes: atLimit },
    },
  });
  await assert.rejects(node.execute.call(rejected), /smaller than 40 MiB/);
  assert.equal(rejected.calls.length, 0);
});

test("complete multipart body includes boundaries and fields in the 45 MiB limit", async () => {
  const params = {
    ...create,
    prompt: "中文 boundary test",
    operation: "edit",
    imageSource: "binary",
    imageBinaryFields: "data,reference",
  };
  const inputs = (a, b) => ({
    data: { mimeType: "image/png", bytes: a },
    reference: { mimeType: "image/png", bytes: b },
  });
  const small = context(params, [{ task_id: "small" }], {
    binary: inputs(Buffer.alloc(1), Buffer.alloc(1)),
  });
  await node.execute.call(small);
  const overhead = small.calls[0].body.length - 2;
  const first = Buffer.alloc(39 * 1024 * 1024);
  const secondLength = 45 * 1024 * 1024 - overhead - first.length;
  assert.ok(secondLength > 0);
  const second = Buffer.alloc(secondLength + 1);
  const exact = context(params, [{ task_id: "exact" }], {
    binary: inputs(first, second.subarray(0, -1)),
  });
  await node.execute.call(exact);
  assert.equal(exact.calls[0].body.length, 45 * 1024 * 1024);
  const excess = context(params, [], { binary: inputs(first, second) });
  await assert.rejects(
    node.execute.call(excess),
    /complete image upload must not exceed 45 MiB/,
  );
  assert.equal(excess.calls.length, 0);
});
test("pixel bounds, older model presets and base64 counts are validated before billing", async () => {
  for (const invalid of [
    { size: "0x1024" },
    { size: "1023x1024" },
    { size: "4000x2000" },
    { size: "1024x256" },
    { model: "gpt-image-1", size: "2048x2048" },
    { count: 2, responseFormat: "b64_json" },
  ]) {
    const ctx = context({ ...create, ...invalid }, []);
    await assert.rejects(node.execute.call(ctx));
    assert.equal(ctx.calls.length, 0);
  }
});
test("custom valid size and output controls reach the API", async () => {
  const ctx = context(
    {
      ...create,
      size: "3840x2160",
      quality: "high",
      options: { outputFormat: "webp", outputCompression: 80 },
    },
    [{ task_id: "image" }],
  );
  await node.execute.call(ctx);
  assert.equal(ctx.calls[0].body.size, "3840x2160");
  assert.equal(ctx.calls[0].body.output_format, "webp");
  assert.equal(ctx.calls[0].body.output_compression, 80);
});

test("the node lists all 17 GPT Image model IDs from both public endpoint contracts", () => {
  const field = node.description.properties.find((p) => p.name === "model");
  const options = field.options.map((x) => x.value);
  const expected = [
    "gpt-image-1",
    "gpt-image-1.5",
    "gpt-image-2",
    "gpt-image-2:reverse",
    "gpt-image-2:official",
    ...["2.5", "2.6"].flatMap((v) =>
      ["flare", "sunburst"].flatMap((name) =>
        ["", ":reverse", ":official"].map(
          (suffix) => `gpt-image-${v}-${name}${suffix}`,
        ),
      ),
    ),
  ];
  assert.deepEqual(new Set(options), new Set(expected));
});

test("2.6 GIF options and 512 preview size reach generation and editing unchanged", async () => {
  for (const operation of ["generate", "edit"]) {
    const ctx = context(
      {
        ...create,
        operation,
        model: "gpt-image-2.6-flare:reverse",
        size: "512x512",
        quality: "max",
        ...(operation === "edit"
          ? { imageUrls: "https://example.com/ref.png" }
          : {}),
        options: {
          outputFormat: "gif",
          complexity: "medium",
          frameCount: 9,
          frameDurationMs: 200,
        },
      },
      [{ task_id: "gif" }],
    );
    await node.execute.call(ctx);
    assert.equal(ctx.calls.length, 1);
    assert.deepEqual(
      Object.fromEntries(
        [
          "model",
          "size",
          "quality",
          "output_format",
          "complexity",
          "frame_count",
          "frame_duration_ms",
        ].map((key) => [key, ctx.calls[0].body[key]]),
      ),
      {
        model: "gpt-image-2.6-flare:reverse",
        size: "512x512",
        quality: "max",
        output_format: "gif",
        complexity: "medium",
        frame_count: 9,
        frame_duration_ms: 200,
      },
    );
  }
});

test("2.6 static markup reaches edit in the documented string and object forms", async () => {
  for (const markup of [
    "https://example.com/overlay.png",
    '{"image_url":"https://example.com/overlay.png"}',
  ]) {
    const ctx = context(
      {
        ...create,
        operation: "edit",
        model: "gpt-image-2.6-sunburst:official",
        imageUrls: "https://example.com/ref.png",
        options: { markup },
      },
      [{ task_id: "edit" }],
    );
    await node.execute.call(ctx);
    assert.deepEqual(
      ctx.calls[0].body.markup,
      markup.startsWith("{") ? JSON.parse(markup) : markup,
    );
  }
});

test("unsupported advanced combinations fail before image submission", async () => {
  const invalid = [
    { model: "gpt-image-2", quality: "max" },
    { model: "gpt-image-2.5-flare", options: { outputFormat: "gif" } },
    { model: "gpt-image-2.5-flare", options: { complexity: "high" } },
    { model: "gpt-image-2.6-flare", options: { frameCount: 9 } },
    {
      model: "gpt-image-2.6-flare",
      options: { outputFormat: "gif", frameCount: 1 },
    },
    {
      model: "gpt-image-2.6-flare",
      options: { outputFormat: "gif", frameDurationMs: 19 },
    },
    {
      model: "gpt-image-2.6-flare",
      options: { outputFormat: "gif", outputCompression: 50 },
    },
    {
      model: "gpt-image-2.6-flare",
      operation: "edit",
      imageUrls: "https://example.com/ref.png",
      options: {
        outputFormat: "gif",
        markup: "https://example.com/overlay.png",
      },
    },
    {
      model: "gpt-image-2.5-flare",
      operation: "edit",
      imageUrls: "https://example.com/ref.png",
      options: { markup: "https://example.com/overlay.png" },
    },
  ];
  for (const parameters of invalid) {
    const ctx = context({ ...create, ...parameters }, []);
    await assert.rejects(node.execute.call(ctx));
    assert.equal(ctx.calls.length, 0);
  }
});

test("simplified task output requires a finished result and an image", async () => {
  const preview = {
    id: "a",
    finished_at: null,
    response: {
      success: true,
      data: [{ url: "https://example.com/preview.png" }],
    },
  };
  const pending = taskResult(preview);
  assert.equal(pending.status, "processing");
  assert.equal(pending.successful, null);
  assert.equal(pending.data, null);
  const missing = taskResult({
    id: "a",
    finished_at: 1,
    response: { success: true, data: [] },
  });
  assert.equal(missing.status, "failed");
  assert.equal(missing.error.code, "missing_image");
  const done = taskResult({
    id: "a",
    finished_at: 1,
    response: { success: true, data: [{ b64_json: "abc" }] },
  });
  assert.equal(done.status, "succeeded");
  assert.deepEqual(done.data, [{ b64_json: "abc" }]);
});

test("task lookups reject response identities unrelated to the requested originals", async () => {
  for (const [parameters, response] of [
    [
      { operation: "get", taskId: "requested" },
      {
        id: "other",
        finished_at: 1,
        response: {
          success: true,
          data: [{ url: "https://example.com/a.png" }],
        },
      },
    ],
    [
      { operation: "getByTrace", traceId: "trace" },
      { id: "a", trace_id: "other" },
    ],
    [{ operation: "getMany", taskIds: "a,b" }, { items: [{ id: "other" }] }],
  ]) {
    const ctx = context({ resource: "task", ...parameters }, [response]);
    await assert.rejects(node.execute.call(ctx), /different|unexpected/i);
    assert.equal(ctx.calls.length, 1);
  }
});
