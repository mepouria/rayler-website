# Rayler Website — Tutorials and Mobile Navigation Fix

## What changed

### Tutorials in the account panel
- The account page now calls `GET /v1/account/tutorials`, which is the endpoint implemented by `TutorialVideoController`.
- The endpoint response is a JSON array, not `{ items: [...] }`; the page accepts the array and the wrapper shape for compatibility.
- Tutorial data is rendered using `title_fa` / `title_en` and `caption_fa` / `caption_en`, selected from the current website language.
- Relative `/media/...` links are resolved against `VITE_API_BASE_URL` when that variable is configured.

### Admin tutorial management
- Product list is loaded from `GET /v1/admin/products?includeArchived=true&page=0&size=100`.
- Per-product tutorials are loaded from `GET /v1/admin/products/{productCode}/tutorials`.
- Video upload is a two-step flow: multipart `POST /v1/admin/tutorials/media` with the form field `file`, then JSON `POST /v1/admin/products/{productCode}/tutorials`.
- The editor now supplies the required Persian and English titles and captions.
- Status changes use `PATCH` and the backend-supported values `draft` / `published`; removal uses the per-product `DELETE` endpoint.

### Mobile navigation
- The public website's hamburger trigger now appears at the same 980px breakpoint where desktop navigation is hidden.
- Account, admin, login, register and cart links are available in the mobile menu; action controls are compacted in the header.
- Mobile menu is scrollable and constrained to the viewport.
- Account and admin sidebars now close automatically after route navigation; drawer width is constrained on narrow devices.

## Files changed
- `src/views/TutorialsView.vue`
- `src/views/AdminTutorialsView.vue`
- `src/layouts/PublicLayout.vue`
- `src/layouts/AccountLayout.vue`
- `src/layouts/AdminLayout.vue`
- `src/redesign.css`
- `src/i18n.ts`

## Applying
1. Extract this archive over the current website source folder, or copy the files above into the corresponding paths.
2. Run `npm ci` and `npm run build` in the website project.
3. Replace the deployed `dist` folder and the web assets bundled with the launcher/product with the new build output. Clear any stale browser/app webview cache if the old requests continue.

No server controller or database migration is required for these source changes; the referenced tutorial routes already exist in the supplied server source.
