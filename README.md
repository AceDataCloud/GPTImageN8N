![GPT Image for n8n](https://raw.githubusercontent.com/AceDataCloud/GPTImageN8N/main/assets/banner.png)

# GPT Image — n8n community node

Generate and edit GPT Image visuals with reference images, size and quality controls, and asynchronous task tracking in n8n via AceDataCloud.

[![npm](https://img.shields.io/npm/v/@acedatacloud/n8n-nodes-gpt-image)](https://www.npmjs.com/package/@acedatacloud/n8n-nodes-gpt-image) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**Package:** `@acedatacloud/n8n-nodes-gpt-image` · **License:** MIT · **Node:** GPT Image

Maintained by **Ace Data Cloud**, connecting to **AceDataCloud's API**. This is not an official package from the model developer. A direct provider subscription does not supply an AceDataCloud API credential.

## What you can build

- Create marketing artwork and product imagery with GPT Image models.
- Edit up to 16 reference images from n8n binary fields or public URLs, with explicit size and quality settings.
- Create PNG, JPEG, WebP or GPT Image 2.6 GIF assets for downstream content pipelines.

Binary image and mask inputs require version 0.1.8 or later. Check the [published npm versions](https://www.npmjs.com/package/@acedatacloud/n8n-nodes-gpt-image) before installing; version 0.1.7 supports editing through public image URLs.

## Installation

In self-hosted n8n, open **Settings → Community nodes → Install**, enter `@acedatacloud/n8n-nodes-gpt-image`, review the package and install. To pin an existing release, append a version shown on npm, for example `@acedatacloud/n8n-nodes-gpt-image@0.1.7`.

See [n8n's installation guide](https://docs.n8n.io/integrations/community-nodes/installation-and-management/). n8n Cloud requires verified community nodes. npm publication and verification are separate; check the n8n node panel for current Cloud availability.

## Operations

| Resource | Operation | Result |
| --- | --- | --- |
| Image | Generate | Create images from text with size, quality and output controls |
| Image | Edit | Edit one or more public image URLs, up to 16 references |
| Task | Get | Retrieve one task's state, result, error and reported cost |
| Task | Get by Trace ID | Recover one task using its original trace ID |
| Task | Get Many | Retrieve up to 50 explicit task IDs as separate n8n items |
| Task | Get Many by Trace IDs | Retrieve tasks matching up to 50 original trace IDs |

## Use the node

Search for **GPT Image** after installation. Choose **GPT Image**; the integration is maintained by Ace Data Cloud, not the model developer. Related search phrases are `gpt image`, `gpt-image`, `image generation`. These are discovery hints, not a claim about search rank or official approval.

- **Self-hosted n8n:** follow [the official community-node installation instructions](https://docs.n8n.io/integrations/community-nodes/installation-and-management/gui-installation/) and install `@acedatacloud/n8n-nodes-gpt-image`. After installation, add a Manual Trigger (or use your existing trigger), then use its next **+** to find the node. This is a processing/query node, not a trigger.
- **n8n Cloud:** use [the verified-node picker](https://docs.n8n.io/integrations/community-nodes/installation-and-management/install-verified-community-nodes/) only when this package is officially available there. Do not paste an unverified package name into Cloud or treat npm publication as verification.
- Create **GPT Image API** in n8n credentials, then paste your raw application API token into **API Token**. See [Credentials](#credentials) for account registration, finding the key in General Application and optional expiry/access/usage limits.

![Official n8n reference: add an action after a trigger](https://raw.githubusercontent.com/n8n-io/n8n-docs/4a84a4229f694c8565dcd0a9cd0af37623fa2cbc/docs/get-started/.gitbook/assets/build-your-first-workflow-get-weather-01.png)

Official n8n tutorial image, referenced on 2026-10-18; its original capture date and exact version are not declared. The pictured HTTP Request node illustrates the native action-picker layout, not this service's installation or output. Use this package's service name in your own picker. [Official source](https://docs.n8n.io/get-started/build-your-first-workflow).

### Read an existing task first

1. Add this node after a trigger and choose **Resource → Task**, **Operation → Get**. Select the credential for this service.
2. Paste an existing task ID returned by this same service. The **Task ID** field is not a prompt or a video/image URL. Leave creation and n8n retry-on-fail off.
3. Execute that query node once. Continue only when `finished` and `successful` are true; inspect `data` for the final media URL. A pending response or task ID is not the final output. Record 401/403 and check access rather than creating a replacement task.

For new creation, choose **Resource → Image**, **Operation → Generate**, then explicitly select the model and inputs. Check [current pricing](https://platform.acedata.cloud/models?utm_source=opensource&utm_medium=referral&utm_campaign=evergreen) and balance before executing once. Keep the returned ID and query it after a timeout; restarting creation can incur another charge. Each incoming item can create a separate task. No model fallback is added by this integration.

The API-key screenshots below are real platform references; this README does not claim that they show an n8n installation or output. Native n8n installation/configuration screenshots must identify the actual package/version and contain no secret. All customer-facing node text and documentation remain English to match [n8n verification requirements](https://docs.n8n.io/connect/create-nodes/build-your-node/reference/verification-guidelines/).

## Credentials

1. Open [Ace Data Cloud → Applications](https://platform.acedata.cloud/console/applications?utm_source=opensource&utm_medium=referral&utm_campaign=evergreen). Sign in, or register an account first.
2. Find **General application**. A general key can use the services available to your account; a dedicated application's key is limited to its service. Check the required service/model access and [current pricing](https://platform.acedata.cloud/models?utm_source=opensource&utm_medium=referral&utm_campaign=evergreen).
3. If no key is shown on the **General application** card, select **Create API Key** first. Copy the **API Key** from the application card, or open **Keys / Manage Keys → Create** to create a separate key for this integration. Give it a recognizable name so you can revoke or rotate it independently.
4. When creating a separate key in **Keys / Manage Keys → Create**, review **Expiration Time**, **Set Usage Limitation**, and **Allowed APIs**. Enable only the restrictions you need, allow the operations you will call, then click **Create** and copy the token from the key list. Task lookup does not grant permission to submit a generation. Confirm the application's balance can cover your first request; any trial allowance is whatever your account currently displays.
5. Copy only the token value, without quotation marks, spaces, or `Bearer `. An API Key / API Token field expects this raw value; only a manually configured HTTP `Authorization` header needs the `Bearer ` prefix. A `platform-...` account-management token cannot replace a generation API key.

![Copy an application API key or open Manage Keys](https://raw.githubusercontent.com/AceDataCloud/SunoDify/8d3d03570e73324220f111f7fe343da0792a8071/_assets/tutorial/get-api-key-en.png)

![Create a separately named key with optional restrictions](https://raw.githubusercontent.com/AceDataCloud/SunoDify/8d3d03570e73324220f111f7fe343da0792a8071/_assets/tutorial/create-api-key-en.png)

Save the key in the client's credential store or the environment variable shown below. Never put it in a prompt, shared workflow, screenshot, or Git commit. If authentication fails, check the full copied value, application/service access, expiration, usage limit, and balance before creating another key.

In n8n, open a node and create a **GPT Image API** credential. Paste the raw value into **API Token**, save, and select this credential on every node that needs it, including task readers.

The token is masked and stored in n8n's credential store. The node sends Bearer authentication only to `https://api.acedata.cloud`. Its credential test queries an empty task batch and does not generate media. Do not use a platform management token.


## Quick start and examples

Import [Generate and wait](examples/generate-and-wait.json), assign credentials to **Create** and **Get Task**, and edit the generation parameters. One manual execution submits once, then queries every 15 seconds. The loop has a 30-minute deadline and explicit failure handling. A deadline stops waiting; it does not cancel a submitted service task.

Import [AI Agent task tool](examples/ai-agent-task-tool.json) to use the node as a read-only tool. Replace the sample task ID, configure the chat model and select the service credential. The agent queries a task once; it does not create media.

With version 0.1.4 or newer, import [Recover a GPT Image task by trace ID](examples/recover-task-by-trace-id.json) when you kept the original trace ID and lost the task ID. Enter that trace ID in **Original Trace ID**, select the GPT Image credential authorized for the original task, then run the workflow once. It queries the existing task and returns its task ID and status. Keep the final image from `data` when `finished` and `successful` are true. For several original trace IDs, use **Get Many by Trace IDs**. The batch response includes the matching tasks.

Additional examples are in [examples/](examples/). They contain no credentials and no pinned or fabricated output.

## Example output

Generated through this node with `gpt-image-2` during live validation:

![Generated example](https://cdn.acedata2.cloud/gpt-image/7eb90fb5966b26f60751907778ec7ecbfe7358193edebed3acc9c1fd40cdd1f7.png)

## Parameters and limits

- Models: GPT Image 1/1.5 and GPT Image 2, 2.5 and 2.6 Flare/Sunburst with their listed `:reverse` and `:official` variants. DALL-E and Nano Banana have separate product nodes.
- Static GPT Image 2 size: `auto` or `WIDTHxHEIGHT`, multiples of 16; at most 3840 per side, 655360–8294400 pixels, aspect ratio at most 3:1. Older models use the three common 1024/1536 presets.
- `xhigh` and `max` quality require GPT Image 2.5 or 2.6. GPT Image 2.6 supports GIF and composition complexity; GIF frame count is 2–16 and frame duration is 20–655350 ms. For a preview use `512x512` or `auto`. GIF has a separate pixel budget, so static 4K limits do not establish valid GIF dimensions.
- Static 2.6 edits may use a transparent PNG annotation as an HTTPS URL, PNG data URL or `{\"image_url\":\"...\"}` object. It must match the first reference image dimensions. GIF cannot be combined with markup or output compression.
- Image count: 1–10; Base64 JSON output requires exactly one image.
- For an edit, choose **Image URLs** for public HTTP(S) references, or choose **Binary Data** and enter the names of the incoming n8n binary fields separated by commas (for example `data,reference`). Each PNG, JPEG or WebP image must be smaller than 40 MiB; the complete multipart request, including fields and boundaries, must not exceed 45 MiB. Reduce larger files, or use accessible image URLs for edits without a mask. Binary values are uploaded directly to AceDataCloud and do not need a public URL.
- With binary input, **Mask Binary Field** optionally names a PNG field up to 4 MiB with an alpha channel and the same dimensions as the first image. Fully transparent pixels mark the editable area. A mask cannot be combined with markup or GIF output.
- `Input Fidelity` applies to editing. Model support for individual output options may differ; check current API documentation.

## Output and task states

With **Simplify** enabled:

- Generation returns `taskId`, `status: "submitted"`, `finished: false`, `successful: null` and `traceId`.
- Task queries return `taskId`, `status` (`processing`, `succeeded` or `failed`), `finished`, `successful`, `data`, `error`, `traceId` and `cost`.
- Final image URLs or Base64 data are inside `data`. A completed task without an image is reported as failed, and pending previews are not exposed as finished output.
- A submission acknowledgment is not a finished result. Continue only when `finished` is true and `successful` is true.

Disable **Simplify** to receive the API response unchanged. Batch queries emit one item per task, preserving the relationship to the originating n8n input item.

## Billing, retries and errors

Generation uses your AceDataCloud balance. Check [current API documentation and pricing](https://platform.acedata.cloud/documents/openai-images-generations?utm_source=opensource&utm_medium=referral&utm_campaign=evergreen) before execution. `cost.amount` is in Credits, not USD; the conversion depends on your current package rate.

Each incoming n8n item sends one generation request. Creation is not retried automatically and the node does not substitute a different model. Re-running Create, enabling retry-on-fail, or restarting the workflow can create another paid task. After a timeout, retrieve the existing task where possible.

HTTP/authentication/parameter errors fail the node with the API's error context. Completed failed tasks are represented as `finished: true`, `successful: false` and an `error`, so downstream nodes can handle them. n8n's continue-on-fail option emits an error item and proceeds with later input items.

## Data handling and compatibility

Only configured text, model choices, selected binary fields or media references and query parameters are sent to AceDataCloud. Input URLs must be accessible to the API. The node has no filesystem access, environment-variable access or telemetry, and no runtime dependencies beyond n8n's workflow API.

Built with the official `@n8n/node-cli`, strict community-package rules and Node.js 24. CI loads the package in current stable n8n **2.43.7**. Older n8n versions are not part of this release's compatibility test matrix. Icons are bundled from the existing Studio/service catalog; see [asset provenance](assets/README.md).

## Development

```sh
pnpm install --frozen-lockfile
pnpm run build
pnpm run lint
pnpm test
```

Programmatic nodes validate conditional media payloads, normalize asynchronous task responses and preserve input-item links. All service requests use n8n's authenticated HTTP helper. Unit tests mock the HTTP boundary; they do not incur generation charges.

Releases are built from merged source through GitHub Actions with `npm publish --provenance`. Publication runs build, lint and tests. Keep published versions immutable and update [CHANGELOG.md](CHANGELOG.md) for new releases.

## Resources and support

- [API documentation](https://platform.acedata.cloud/documents/openai-images-generations?utm_source=opensource&utm_medium=referral&utm_campaign=evergreen)
- [AceDataCloud Studio](https://studio.acedata.cloud?utm_source=opensource&utm_medium=referral&utm_campaign=evergreen)
- [Report an issue](https://github.com/AceDataCloud/GPTImageN8N/issues)
- [n8n community-node documentation](https://docs.n8n.io/integrations/community-nodes/)

Include the package version, n8n version, operation and a redacted error when reporting issues. Never include API tokens or private media.

## Reproduce the package installation check

Run `pnpm run build && bash scripts/smoke-docker.sh` with Docker available. The script creates `npm pack`, installs that exact tarball in isolated n8n 2.43.7, checks bundled native metadata, help links, icons and masked credential fields, imports the credential-free smoke workflow, and confirms execution stops before any API call. The archive manifest and loading log are saved in `artifacts/`. This checks real host package installation/loading and missing-credential behavior; it does not prove ordinary UI search, an authorized service response, a terminal media task, billing or acquisition.
