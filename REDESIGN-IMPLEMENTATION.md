# Rayler client redesign pass

- Public storefront composition refreshed: editorial product artwork, improved product cards, consistent navigation action geometry, and notification signal-center redesign.
- GSAP timelines and ScrollTrigger are used for intro staging, parallax depth, grid movement, reveal sequencing, and launcher feature depth. Route cleanup remains in `useGsapMotion`.
- Intel uses Tiptap extensions (tables, highlight, color, YouTube, placeholder, text-style, image, links, alignment, underline, history) with DOMPurify output sanitization.
- Admin tutorials use product codes in route URLs, support cover thumbnail uploads, and revoke local object URLs. Account tutorial response parsing supports common page wrapper shapes.
- A custom competitive-rank insignia presentation replaces flat generic badge pills.
- Audit date filters use the Vue Persian Calendar Datepicker with Gregorian/Jalali mode switch.
- Shared modal skin is enhanced globally.

Install updated dependencies with `npm install`, then run `npm run build`.
