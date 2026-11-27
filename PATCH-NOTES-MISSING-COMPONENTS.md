# Rayler Website – Missing Components Repair

This package restores the five Vue components imported by existing website views:

- `src/components/media/RaylerVideoPlayer.vue`
- `src/components/gamification/GamificationBadges.vue`
- `src/components/notifications/EmailTemplateBuilder.vue`
- `src/components/intel/IntelPageRenderer.vue`
- `src/components/intel/IntelPageBuilder.vue`
- `src/grapesjs-plugins.d.ts` (TypeScript declarations for the GrapesJS presets)

The implementation keeps the existing page contracts intact:

- Video player accepts `src`, `poster`, and `title`.
- Badge component accepts `badges` and optional `compact`.
- Email builder emits `update:html`.
- Intel renderer accepts serialized `content` in the existing `grapesjs` or `legacy` format.
- Intel builder accepts `initial-content` and exposes `getContent()` through its component ref.

No existing view or API route was changed. The website already declares GrapesJS and both presets in `package.json` / `package-lock.json`.

## Apply

Extract this ZIP over the existing `website` directory, replacing files when prompted. Then run:

```powershell
npm ci
npm run build
```

The package was checked for ZIP integrity and all relative imports in `src` resolve. A full Vite / vue-tsc build could not be run in the generation environment because npm dependency installation did not complete (registry/cache issue); therefore the build is not claimed as verified.
