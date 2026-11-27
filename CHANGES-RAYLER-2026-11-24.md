# Rayler Website — changes 2026-11-24

- Recolored the site and admin workspace to match Rayler Control: graphite/charcoal surfaces, muted text, and lime `#c8f169` as the primary accent.
- Added responsive safety rules for narrow screens, tables, forms, dashboards, menus and admin panels; added the separate News/Journal experience.
- Added public Journal feed and article detail pages with safe Markdown rendering, approved comments only, and login-gated comment submission.
- Added admin Journal editor with toolbar/preview, draft/publish/archive flow, comment open/closed controls and comment approval/rejection queue. Journal is separate from Community.
- Added site controls for the default comment-enabled and admin-approval settings for new Journal posts.
- Admin dashboard now polls product and Launcher presence every 15 seconds and shows current 45-second distinct-user counts by product/version.
- Launcher management page polls live count by release version without refreshing the whole page.
- Public Launcher download page only shows Setup EXE and/or MSI when available. It never renders a ZIP download button, and it handles Setup-only, MSI-only, both, or neither.
- Admin discount editor supports one phone number per line and multi-product scope; validation errors identify a code assigned to another phone or product.
- Admin license details show account/device usage, last use, editable feature allow-list and scoped suspend/reactivate controls.
- Ticket create sends the JSON part with `application/json`; the Server also remains tolerant of older `application/octet-stream` payload parts.

## Build

```powershell
npm ci
npm run build
```

The dependency install/build was **not completed in the preparation environment** because the required npm dependencies were not available in the local cache and package download timed out. Install dependencies on the development machine and run the command above before deployment. Configure `VITE_API_BASE_URL` in `.env` or the deployment environment for the production API.
