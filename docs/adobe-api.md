# Adobe Firefly API in DEKA

Use Connections → Adobe Firefly Services. Create OAuth Server-to-Server credentials with Firefly Services in Adobe Developer Console, enter Client ID/Client Secret and the exact provisioned scopes, then save. Empty inputs keep saved credentials. To restore default scopes explicitly paste the default list below. Keys remain encrypted and scoped to the signed-in Site account; no ChatGPT connector credential is copied into the app.

“Kiểm tra OAuth Adobe đã lưu” checks IMS token issuance only. It creates no image job and does not establish Firefly entitlement, available credits or permission for every model. The status is invalidated when Adobe credentials/scopes change. Token lifetime comes from `expires_in`; the Worker caches at most64 tokens in memory and refreshes once after an authenticated status GET returns401. Tokens and secrets are never returned to the browser or written as plaintext records.

Default scope: `openid,AdobeID,session,additional_info,read_organizations,firefly_api,ff_apis`.

## Generate a master

Select Adobe, then “Sinh master mới”. Supported models are Image3, Image4 Standard and Image4 Ultra; access depends on the account. Prompt limit1024characters, one variation per job. Optional reference images are uploaded and used as a structure reference with strength0–100. This is generative guidance, not pixel-preserving editing.

The app offers exact common V3 sizes2048×2048,2304×1792,1792×2304 and2688×1536. Their shorthand aspect names in Adobe docs are approximate; a2:1 wall still needs a reviewed crop. The app never presents these outputs as a28K print master.

## Edit a selected area

White mask pixels edit, black pixels protect. Source and mask share one supported canvas. The source fits that canvas without stretching, with the same scale/offset used for the mask. Black mask padding protects the outside. The response is mapped back through that recorded frame and only the original selected rectangle is composited, with optional feather. A mismatched response aspect is blocked. The original outside the selection remains unchanged in the verified PNG workflow. Browser image edits are8-bit; they do not preserve a native16-bit master or prove printer color accuracy.

Input uploads are limited to8MiB/file in this app, below Adobe's documented15MB upload limit. Large generation references may be converted to JPEG. Large fill working sources fall back to JPEG when necessary; masks stayPNG. Only image work is sent to Adobe; print cuts and geometry remain local/native.

## REST contract

- IMS: POST `https://ims-na1.adobelogin.com/ims/token/v3`, form-encoded client_credentials.
- Upload: POST `https://firefly-api.adobe.io/v2/storage/image`, raw image bytes, actual MIME.
- Generate: POST `/v3/images/generate-async`, `x-model-version`, prompt, numVariations1, size, optional `structure.imageReference.source.uploadId`.
- Fill: POST `/v3/images/fill-async`, top-level `image.source.uploadId` and `mask.source.uploadId`, invert false, prompt, numVariations1 and explicit size. No generation model header is added to Fill.
- HTTP202 supplies jobId/statusUrl/cancelUrl. The app validates authenticated polling URLs as HTTPS Firefly Adobe hosts under `/v3/status/`. A successful image is at `result.outputs[0].image.url`.
- Pending/running/cancel_pending remain active; succeeded downloads and caches the image; failed/cancelled/canceled/timeout are terminal. Image downloads carry no Adobe credentials. One idempotent local ID prevents duplicate paid submissions on retries.

Keep the app open until completion is cached. There is no public webhook on this private Site. Closing the app does not cancel provider charges; reopening resumes polling.

## Verification

Mocked-provider integration checks cover OAuth without image spend, encrypted settings, token reuse/refresh, source-free generation, structure reference uploads, fill payload, regional polling, signed result caching, paid idempotency, owner isolation, cancellation and invalid inputs/URLs. Native-canvas checks validate actual source/mask alignment, mask polarity, response unpadding, mapped colors and every pixel outside the ROI. Frontend initialization tests exercise Adobe generation from no source image. These are not live account acceptance tests. No real Adobe image job was run for this change; live use needs the user's Firefly credentials and entitlement.

Official sources checked:

- https://developer.adobe.com/firefly-services/docs/firefly-api/api/#operation/generateImagesV3Async
- https://github.com/AdobeDocs/ffs-firefly-api/blob/main/static/firefly-api.json
- https://developer.adobe.com/firefly-services/docs/firefly-api/guides/concepts/masking/
- https://developer.adobe.com/firefly-services/docs/firefly-api/guides/concepts/structure-image-reference/
- https://developer.adobe.com/firefly-services/docs/firefly-api/guides/how-tos/using-async-apis

The one-pass mechanical UI detector reported only existing comparison-image placeholders inside a hidden container and a legacy colored-shadow declaration overridden by the current neutral dialog shadow. No automatic hooks or detector exceptions were enabled. Managed browser visual QA remains unavailable without `cua_repl.js`; this change was verified with the described Node/native-canvas tests.
