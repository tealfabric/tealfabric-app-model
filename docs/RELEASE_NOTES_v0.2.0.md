# Tealfabric App Model v0.2.0 Release Notes

**Status:** Draft  
**Date:** 2026-12-22  
**From:** `0.1.0` (2026-11-02)  
**To:** `0.2.0`  
**ProcessFlow interface:** `INTERFACE_VERSION` stays `1.0.4`

App Model `0.2.0` updates the reference SPA so a published `document_mode: stored_document` WebApp can open a subpath after the platform hash redirect. The same draft also records the backend template move, the `upload_file` helper change, and the ProcessFlow file-store documentation that landed with commit `a550055`.

Root `VERSION`, `README.md`, and `frontend/package.json` still read `0.1.0`. Bump those files when this draft becomes the published `0.2.0` release.

## Who should upgrade

Upgrade a deployed App Model tenant when the TealFabric platform redirects a `document_mode: stored_document` subpath GET to the public WebApp root plus `#/{suffix}`.

Example after the platform change:

```text
GET https://dev.tealfabric.io/app-model/items
→ 302 Location: https://dev.tealfabric.io/app-model#/items
→ GET https://dev.tealfabric.io/app-model
→ 200 stored shell
→ SPA reads location.hash and opens /items
```

App Model `0.1.0` used React Router `BrowserRouter` with basename `/app-model`. That router reads `location.pathname`. After the stored-document redirect, `location.pathname` is the public root `/app-model`, so `0.1.0` does not open `/items` from `#/items`.

Keep `0.1.0` only on a platform that still serves stored-document suffixes as history paths. After the hash redirect ships, deploy `0.2.0`.

## Hash routing for `document_mode: stored_document`

The App Model shell stays `document_mode: stored_document`. `backend/scripts/deploy-platform.mjs` now sends `document_mode: "stored_document"` on WebApp create and update.

Client routing in `0.2.0`:

| Piece | `0.1.0` | `0.2.0` |
|-------|---------|---------|
| Router | `BrowserRouter` with basename `/app-model` | `HashRouter` with no basename |
| View source | `location.pathname` | `location.hash` |
| Load helper | none | `captureHashRouteOnLoad()` in `frontend/src/main.tsx` reads the path after `#` before React mounts |
| In-app URLs | `/app-model/items` | `/app-model#/items` |
| BFF POST URL | public WebApp root | public WebApp root. `VITE_ROUTER_BASENAME=/app-model` is that public path. It is not a `HashRouter` basename |

On load, `captureHashRouteOnLoad()` turns `#/items` into route `/items`. It also normalizes `#items` to `#/items`. Query parameters stay on the document URL, before the hash, for example `/app-model?ref=mail#/items`.

BFF calls still `POST` `{ action, payload }` to the public root `/app-model`. `resolveWebappPublicPath()` replaces `resolveRouterBasename()` for that public path. The SPA does not POST to `#/login` or `#/items`.

Unauthenticated load of `#/items` sends the visitor to `#/login` and keeps `from: "/items"` so a successful login can return to `/items`.

## Backend template layout

`0.1.0` kept the BFF template under `backend/tenants/_template/`. `0.2.0` moves those files to `backend/`:

| `0.1.0` path | `0.2.0` path |
|--------------|--------------|
| `backend/tenants/_template/WEBAPP.md` | `backend/WEBAPP.md` |
| `backend/tenants/_template/snippets/` | `backend/snippets/` |
| `backend/tenants/_template/lib/app-helpers.ts` | `backend/lib/app-helpers.ts` |
| `backend/tenants/_template/scripts/deploy-platform.mjs` | `backend/scripts/deploy-platform.mjs` |
| `backend/tenants/_template/config/` | `backend/config/` |

The demo still deploys one WebApp named `app-model` with public URI path `/app-model`. Tenant copies under `backend/tenants/tenant-<uuid>/` are no longer part of this repository layout.

## File upload handler

`upload_file` in `backend/snippets/05_upload_file.ts` writes tenant binary bytes with `tf.documents.upload`:

```typescript
const uploaded = await tf.documents.upload({
  destination_path: FILES_PREFIX,
  filename: safeName,
  content_base64: contentBase64,
  ...(siblingTenantId ? { tenant_id: siblingTenantId } : {}),
});
```

`0.1.0` decoded base64 and called `$file_put_contents`. That helper stores UTF-8 text, so binary uploads were a prototype. `0.2.0` requires the `api` capability for `tf.documents.upload` and still records metadata in DataPool schema `app_model_files`. Optional `process_input.tenant_id` stores the file in a linked sibling workspace.

The BFF action name `upload_file` and the request fields `filename` and `content_base64` stay the same.

## ProcessFlow documentation

The bundled ProcessFlow guides now name three stores:

| Store | Write |
|-------|-------|
| Local file for this execution | `tf.files.write(relativePath, content)` |
| Tenant storage, UTF-8 text | `file_put_contents(path, content)` |
| Tenant storage, binary | `tf.documents.upload({ destination_path, filename, content \| content_base64 })` |

Snippets call `tf.documents.upload` and `tf.documents.read`. They do not `POST` or `GET` `/api/v1/documents` to write or read those bytes. `docs/SANDBOX_COMPLIANCE.md`, `docs/processflow/Code_Snippets/File_Operations.md`, `docs/processflow/PROCESSFLOW_SANDBOX_TF_API.md`, and `docs/processflow/interface/v1/services.md` carry that contract. `INTERFACE_VERSION` remains `1.0.4`.

## Upgrade steps

1. Confirm the target platform redirects a `stored_document` subpath GET to the public root plus `#/{suffix}`.
2. Check out App Model `0.2.0`.
3. Rebuild the SPA: `cd frontend && npm install && npm run build`.
4. Redeploy processes, the WebApp shell, and CDN assets with `node backend/scripts/deploy-platform.mjs`. Confirm the published WebApp has `document_mode: stored_document`.
5. Open `https://<platform>/app-model`, sign in as a platform user with `role: user`, then open `https://<platform>/app-model/items`.
6. Confirm the address bar becomes `/app-model#/items` and the Items page loads.
7. Confirm BFF POST still targets `/app-model` and Items, Files, and Integrations still return data.
8. Upload a file from the Files page and confirm `upload_file` stores bytes through `tf.documents.upload`.

Local Vite development still uses `VITE_BFF_URL` for BFF POSTs. Client routes on localhost are hash routes such as `http://127.0.0.1:5173/#/items`.

## Breaking changes

- Client routes move from history paths (`/app-model/items`) to hash routes (`/app-model#/items`). Bookmarks that used the history path still work as entry URLs after the platform redirect, provided the published SPA is `0.2.0`.
- `BrowserRouter` and `resolveRouterBasename()` are removed from the SPA. Forks that copied `0.1.0` routing must switch to `HashRouter` and read `location.hash` on load.
- The deploy entrypoint path changes from `backend/tenants/_template/scripts/deploy-platform.mjs` to `backend/scripts/deploy-platform.mjs`.
- `upload_file` writes with `tf.documents.upload`. A step that still uses `$file_put_contents` for that binary upload is the `0.1.0` prototype.

Auth, DataPool schema names (`app_model_items`, `app_model_files`), process names (`app-model-*`), and the BFF action list stay the same.

## Known issues in this draft

These items are present on current `main` after `a550055`. Resolve them before treating `0.2.0` as a finished release.

1. **Version files.** `VERSION`, `README.md`, and `frontend/package.json` still say `0.1.0`.
2. **Stale template paths.** `README.md`, `AGENTS.md`, `docs/PLATFORM_SETUP.md`, and `backend/README.md` still mention `backend/tenants/_template/`. The files now live under `backend/`.
3. **Deploy frontend path.** `backend/scripts/deploy-platform.mjs` still sets `REPO_ROOT` with `join(TENANT_DIR, "../../..")`. After the template moved from `backend/tenants/_template/` to `backend/`, that expression resolves three directories above `backend/` (`/Users/jarlah` on the current checkout) and looks for `frontend/dist` there. Update `REPO_ROOT` to the repository root before running deploy.

## Related documents

- [ARCHITECTURE.md](ARCHITECTURE.md) — SPA, WebApp shell, and BFF
- [PLATFORM_SETUP.md](PLATFORM_SETUP.md) — deploy and hash-route checks
- [API_CONTRACT.md](API_CONTRACT.md) — BFF actions
- [SANDBOX_COMPLIANCE.md](SANDBOX_COMPLIANCE.md) — sandbox capabilities
- [../backend/WEBAPP.md](../backend/WEBAPP.md) — stored-document shell and hash load
- [../CHANGELOG.md](../CHANGELOG.md) — repository changelog
- Platform GET contract: [WebApps: static HTML documents](https://tealfabric.io/docs/05_apps-webhooks-and-surfaces/webapps/51-Webapps_Static_HTML_Documents)
