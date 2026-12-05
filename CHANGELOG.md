# Changelog

## 0.1.8

- Edit images directly from n8n binary fields, with an optional binary PNG mask; existing URL-based workflows remain supported.

## 0.1.7

- Add GPT Image 2.6 and missing explicit reverse model choices, plus supported quality, GIF, complexity and static annotation controls.
- Keep image tasks pending until a finished image result exists and reject mismatched task identities.

## 0.1.6

- Clarify how to create the first API key from the General application card.

## 0.1.5

- Correct the General Application key setup instructions in the packaged README.

## 0.1.4

- Add single and batch trace ID lookups for existing GPT Image jobs.
- Add a read-only recovery workflow that looks up the original job after a lost task ID.

## 0.1.3 — 2026-11-28

- Show GPT Image as the node name and use the matching service name in credentials.

## 0.1.2 — 2026-10-19

- Add service-name search aliases, in-node help and API-key setup notice.
- Clarify native installation, credential placement and same-task retrieval before creation.
- Preserve node IDs, operation/model values, API payloads, billing and retry behavior.

- Install the exact npm tarball in stable n8n 2.43.7 and verify native metadata and missing-credential behavior.

## 0.1.1

- Publish the illustrated API key onboarding and tagged setup/documentation links.
- Keep API operations and request behavior unchanged.

## 0.1.0

Initial public release: Generate and edit GPT Image visuals with reference images, size and quality controls, and asynchronous task tracking in n8n via AceDataCloud. Includes task queries, API-token credentials, AI Agent tool support, Studio brand icons, workflow examples, and automated validation.
