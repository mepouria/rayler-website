# Rayler motion system

The public website now uses **GSAP 3.15.1** with the official **ScrollTrigger** plugin.

## What is animated

- Home page: layered hero-orb motion, floating product spotlight, scroll-scrubbed depth/parallax, and reveal motion on sections as they enter the viewport.
- Product catalog: animated console orbits, floating game symbol, ambient catalog lights, scroll parallax, and entrance motion for the catalog controls.
- Launcher page: orbital rings, floating launcher preview and badges, status/progress pulse, and scroll-triggered benefit/install sections.
- Shared reveal directive: uses GSAP + ScrollTrigger when both are available; otherwise the IntersectionObserver/CSS reveal path remains active.

## Loading and fallback

To avoid making the initial Vue render wait on a remote script, GSAP is loaded asynchronously from a pinned jsDelivr URL. If that CDN is unavailable, the loader retries the same pinned version on unpkg. If both fail, existing CSS and IntersectionObserver effects remain in place and all content stays visible.

The version is intentionally pinned to avoid an unreviewed major/minor change changing production animation behavior. To update it, change `GSAP_VERSION` and the preload URLs together:

- `src/composables/gsapMotion.ts`
- `index.html`

GSAP is framework-agnostic and has no runtime dependencies. ScrollTrigger is loaded as its official GSAP plugin and registered before route-scoped animations are created.
