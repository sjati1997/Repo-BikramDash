# Brief: build a corporate website in plain HTML/CSS/JS, following the design system of a reference site

You are building a multi-page marketing website for **[NEW BRAND NAME]** with plain HTML, CSS and vanilla JavaScript (small, pinned CDN libraries are fine where noted). It must match the *standard* of a reference site, the RKS Technology Group website (built with Next.js + Tailwind + Framer Motion). That means the same architecture, page structure, UI/UX patterns, motion language, typography system, image treatment and level of polish.

**Do not copy the RKS brand.** This site has its own logo at **[PATH TO LOGO FILE]**. Derive every colour, the signature shape motif and the brand accents from that logo, using the same method RKS used on its own logo (described below). The goal is a sibling site: same craftsmanship and structure, its own identity.

Read this whole brief before writing code. Where it says "RKS uses X", treat it as the pattern to reproduce with this brand's values.

---

## 1. First step: derive the brand system from the logo

Open the logo file and work out the following. Write the results as CSS custom properties in `:root` (see section 3) and as a comment block that explains each choice.

1. **Palette roles.** Sample the logo's colours and give each one a *role*. RKS's logo has three colours, mapped like this:
   | Role | RKS value | Used for |
   |---|---|---|
   | `--brand` (primary) | `#1800AD` indigo | Primary buttons, icon tiles, the main coloured band, active nav underline |
   | `--brand-2` (secondary) | `#004AAD` blue | Links, hover states, the closing CTA band, left-border accents |
   | `--highlight` (accent) | `#FFDE59` yellow | Fills and text **only on dark/brand backgrounds** (eyebrows on dark, icons inside brand tiles, CTA buttons on dark), `::selection` |
   | `--ink` | `#0D0B2E` deep navy | Site background gradient base, footer |
   | `--surface` | `#F3F3F6` cool grey | Muted panels, fact boxes, contact section background |
   | `--background` | `#FCFCFD` | Light content panels |
   | `--foreground` | `#14122B` | Body text (a very dark tint of the brand, not pure black) |
   | `--muted-foreground` | `#565470` | Secondary text |
   | `--border` / `--input` | `#E3E2EB` / `#D6D5E0` | Hairlines, input underlines |
   | `--brand-soft` | `#EEECFB` | Pale tint of primary for idle icon tiles and hover fills |
   | `--highlight-soft` | `#FFF7D6` | Pale tint of the accent |

   If the new logo has fewer than three colours, create the missing role as a shade or tint of an existing one. If it has more, choose the three strongest and keep the rest out of the UI. Make `--ink` a very dark shade of the primary hue, and make the neutrals faintly tinted toward it.

2. **Contrast check.** Check WCAG AA for every pairing you use (4.5:1 for body text, 3:1 for large text and UI). RKS found that yellow text on white fails, so it restricts the accent to dark backgrounds. Find the equivalent restrictions for this palette and write them down in the CSS comment.

3. **Signature shape.** RKS took its "leaf" corner from the logo's shapes: top-left and bottom-right corners rounded, the other two square (`border-radius: 1.5rem 0 1.5rem 0`). It is used at three sizes (`.rounded-leaf-sm` 0.5rem, `.rounded-leaf` 1.5rem, `.rounded-leaf-lg` 3rem) on icon tiles, photo frames, CTA bands, the content sheet and badges. Other cards and buttons stay square-cornered. Find this logo's equivalent geometric signature (a corner treatment, a cut, a curve or an angle) and define it as a small set of utility classes. Use it with the same restraint.

4. **Mark as vector.** Redraw the logo's symbol (not the wordmark) as inline SVG paths, with each shape filled by its brand variable. This lets you reuse it as: a small badge, an outline watermark (stroke only, ~6–15% opacity) in the footer and CTA band, and separate parallax layers in the hero.

5. **Brand bar.** Build a small accent from the logo colours. RKS uses three 16×4px bars side by side (primary, secondary, accent) before every eyebrow label, plus a full-width 4px rule split 3fr / 2fr / 1fr at the top of the footer. Make the same pair of elements with this brand's colours.

---

## 2. Site architecture and file structure

Static, multi-page, no build step required. Suggested layout:

```
/index.html           Home
/about.html           About
/services.html        Services
/approach.html        Approach
/contact.html         Contact
/404.html
/assets/css/tokens.css      :root variables only
/assets/css/base.css        reset, typography, utilities (container, section spacing, signature-shape classes)
/assets/css/components.css  header, footer, buttons, cards, form, bands
/assets/css/motion.css      keyframes, reveal states, spotlight, reduced-motion rules
/assets/js/site.js          header, mobile menu, reveal observer, footer year
/assets/js/network-canvas.js
/assets/js/effects.js       tilt, magnetic, spotlight, pointer parallax
/assets/js/approach-steps.js
/assets/js/contact-form.js
/assets/js/content.js       (optional) one object holding all copy, nav, contact details
/assets/img/...             logo, mark SVG, section photos, CREDITS.md
/robots.txt  /sitemap.xml  /favicon.svg
```

**Single source of truth for content.** RKS keeps all copy, navigation, contact details, services, values, form topics and page banners in one config object, and every component reads from it. Missing contact details (`null`) simply hide their rows. Plain HTML can't fully match that, so either (a) keep all copy in `content.js` and render the repeated parts (nav, footer, service cards) from it, or (b) write the copy into the HTML but keep header and footer identical in every file. Prefer (a) for header, footer and nav so there is one place to edit them. All important text must still be in the HTML on first paint for SEO; don't render whole pages client-side.

**Navigation (identical on every page):** Home · About · Services · Approach · Contact, plus a primary CTA button ("Contact us" / "Connect with us") at the right of the header.

---

## 3. Layout system

- **Container:** `max-width: 76rem; margin-inline: auto;` with side padding of 1.25rem → 2rem (≥640px) → 3rem (≥1024px).
- **Section spacing:** `padding-block: 5rem` → `7rem` at ≥768px.
- **Grid:** 12-column CSS grid on large screens. Common splits are 7/5, 5/7, 6/6 and 8/4. Everything stacks to one column on mobile.
- **Layered page model (the most distinctive structural idea, so reproduce it):**
  1. A **fixed, full-viewport live background** behind every page: a radial gradient from `--brand` (top-right, `radial-gradient(120% 90% at 85% 10%, brand 0%, mix(brand 55%, ink) 38%, ink 75%)`), a faint 72px white grid at 7% opacity, and the animated network canvas (section 6.1) on top. The `body` background is `--ink`.
  2. **Page banners and some sections sit directly on that dark background** with white text.
  3. **Light content "sheets"**: a `--background` panel with `max-width: 100rem`, inset from the viewport edges (`width: calc(100% - 2rem)` at ≥640px and `calc(100% - 4rem)` at ≥1024px), large signature-shape corners, `overflow: hidden`, and a soft shadow (`0 -30px 80px -40px rgb(0 0 0 / .6)`). The dark live background stays visible around the sheet's edges, and content scrolls over the fixed background.
  4. Pages alternate between dark-on-background sections and light sheets.
- **Header** is fixed, always solid (`--background` at 95% with `backdrop-filter: blur`), and gets a soft brand-tinted shadow once scrolled past 12px. It is 64px tall on mobile and 80px at ≥768px. Set `scroll-padding-top: 5.5rem` on `html`.

---

## 4. Typography

- **Two Google Fonts:** a sturdy grotesque for headings, chosen to echo the logo's wordmark (RKS uses **Archivo**), and a highly legible humanist sans for body text (RKS uses **Noto Sans**). Look at this logo's wordmark and pick a heading face with a similar character. Keep a neutral body face. Load both with `display=swap` and preconnect.
- **Headings:** bold (700), tight tracking (`letter-spacing: -0.02em`), `text-wrap: balance`.
  - Hero H1: 2.6rem → 3.75rem (sm) → 4.5rem (lg), line-height 1.04.
  - Page-banner H1: 2.25rem → 3rem → 3.75rem, line-height 1.08.
  - Section H2: 1.875rem → 2.25rem → 2.75rem, line-height 1.12.
  - Card H3: 1.125–1.5rem.
- **Body text:** 1rem → 1.125rem on larger screens, line-height ~1.65, `text-wrap: pretty`, secondary copy in `--muted-foreground`, max width about 42rem.
- **Eyebrow labels** (above every section heading): 0.75rem, weight 600, uppercase, `letter-spacing: 0.18em`, preceded by the brand bar. Colour is `--brand` on light backgrounds and `--highlight` on dark ones.
- **Buttons and small links:** uppercase, 0.75rem, weight 600, wide tracking (0.14em to `widest`).
- **Large decorative numerals** ("01", "02"…) in the heading font with `tabular-nums`, at ~10% brand opacity on cards.
- A full stop in the secondary colour after step titles ("Listen**.**") is a nice detail. Reuse it if it fits.

---

## 5. Components and UI patterns

Build each as reusable markup and CSS:

- **Buttons:** square corners, uppercase small text, heights 36 / 40 / 44px (sm / default / lg). Primary is `--brand` and hovers to `--brand-2`. On dark backgrounds the primary CTA is `--highlight` with dark text and hovers to white. The secondary button on dark is an outline (`border: white/40`, `background: white/5`, backdrop blur) that brightens on hover. A trailing arrow icon slides 4px right on hover. Add `translateY(1px)` on `:active`. Focus ring: 2px `--ring` with an offset.
- **Section heading block:** eyebrow + H2 + optional description, left-aligned by default, with a light-text variant for dark backgrounds.
- **Icon tile:** a square in the signature shape, 40–64px, in `--brand-soft` with a `--brand` icon. On card hover it becomes `--brand` with a `--highlight` icon (300ms colour transition).
- **Service card:** white card with a 1px border and square corners. It has an icon tile at top-left, a large faded number at top-right, H3, description, and an uppercase "Enquire ↗" link whose `::after` covers the whole card so the card is clickable. On hover the card lifts `-4px`, the border becomes `brand/40`, a soft shadow appears and the arrow nudges up-right. Add a spotlight effect (section 6.5).
- **Hairline feature grid:** cells separated by 1px gaps over a `--border` background (`gap: 1px; padding: 1px`). Cells tint to `--brand-soft` on hover. The last cell is a solid `--brand` "Contact us →" tile that keeps the grid even.
- **Brand band (stats / "why us"):** full-width `--brand` section with a photo blended in (`mix-blend-mode: screen`, ~55% opacity, masked to fade out behind the text), a headline + paragraph on the left, and a 2×2 grid of icon+label items on the right (gap-px over white/15, items `brand/85` with backdrop blur, icon tiles in `--highlight`).
- **Closing CTA band:** on every page except Contact. Signature-shape panel in `--brand-2` with a photo behind it (`mix-blend-mode: luminosity`, 40%), a left-to-right gradient so the text side stays readable, the logo mark as a stroke-only watermark in a corner, heading + 2 paragraphs (8 cols) and a magnetic `--highlight` button (4 cols).
- **Photo frames:** signature-shape corners, a large soft brand-tinted shadow (`0 40px 70px -40px` of a dark brand tone), and a brand gradient overlay from one edge (`linear-gradient(to top, brand/45, transparent)`). Wrap them in a 3D tilt card. A small **floating badge** (white, signature-shape, with the mark + company name) or a **quote card** (`--brand` with a `--highlight` quote icon) overlaps one corner and sits forward in 3D (`translateZ`).
- **Fact box ("Company at a glance"):** `--surface` panel with a signature shape. A `<dl>` in 3 columns, each item with a 2px `--brand-2` left border, an uppercase label and a value.
- **Value emblems:** custom 64×64 inline SVG icons. Each sits on the signature-shape badge in `--brand` (turning `--brand-2` on hover), with white line art (stroke 2.6, round caps) and one accent stroke in `--highlight`. Use these for company values instead of generic icons. Value cards lift and the emblem rotates `-3deg` and scales 1.05 on hover.
- **Vision/Mission pillar cards:** white card, 56px brand icon tile, H3, paragraph, and a 4px `--highlight` bar across the top that scales in from the left on hover (500ms).
- **Icons:** Lucide line icons (stroke width 1.75) via a pinned CDN build or inline SVGs. Use them consistently and mark every decorative icon `aria-hidden="true"`.

### Header
Logo at left (the full lockup, 44px tall → 56px on desktop). Desktop nav links are 14px and medium weight, with a 2px `--brand` underline that scales in from the left on hover and stays on the current page (`aria-current="page"`). On the right there is an optional small line of office hours (clock icon in `--brand-2`, 11px) stacked above the primary CTA. On mobile a hamburger toggles a panel that slides open (height + opacity, 300ms). Each link fades in from `x: -8px` with a 40ms stagger, links are large (1.25rem heading font) with a hairline between them, and the CTA is full-width at the bottom. The menu closes on Escape (returning focus to the toggle) and when resizing to desktop, and focus moves to the first link when it opens. Include a "Skip to content" link as the first focusable element.

### Footer
`--ink` background with the 3-colour brand rule on top. Two large blurred brand-colour glows (`filter: blur(64px)`, 30–45% opacity) and the logo mark as a giant stroke-only watermark at 6% opacity. 12-column layout:
- **5 cols:** the logo on its own white signature-shape tile (it needs a light backdrop), tagline in the heading font, description, and social icons (hidden if there are none).
- **3 cols:** "Explore" nav. The heading is an uppercase `--highlight` eyebrow.
- **4 cols:** "Contact": address, email, phone, website and hours, each with a `--highlight` icon, plus a "Send us a message →" `--highlight` button.
- **Bottom bar:** "© {year} {Legal name}. All rights reserved." on the left and "Back to top ↑" on the right. Links are white/70 and turn white on hover.

### Inner-page banner
Sits on the dark live background with white text, padding top 8rem → 10rem. It contains a breadcrumb (Home › Page), an eyebrow with the brand bar, a big H1 and an optional lead paragraph (white/80). Entrance animation: fade + slide up 12px, 700ms, staggered 0 / 60 / 120 / 180ms.

### Contact form
A white card with a signature shape, a 4px `--brand` top border and a soft shadow. Two-column grid: Name*, Email*, Phone, "What can we help you with?"* (a native `<select>` with a custom chevron), and Message* (full width, with a live "123 / 5,000" character counter). **Inputs are underline-only:** transparent background, bottom border `--input`, which turns `--ring` on focus and red when invalid. Labels sit above the fields with a `--brand` asterisk for required fields. Validate on blur, then live. Show inline errors with an alert icon and link them via `aria-describedby`. Add a hidden honeypot field and a "time since page load" check against bots. The submit button shows a spinner and "Sending…" and guards against double submits. On success the form swaps (fade, `y: 8px`) for a confirmation panel with a check icon in a brand tile, "Thank you — message sent.", and a "Send another message" button, and focus moves to it. On error, show a banner with a red left border and keep the user's input. The form needs a backend endpoint, so leave it configurable as a single constant (`FORM_ENDPOINT`) and ask the owner which service to use. Don't hard-code a third-party service.

Next to the form (5/7 split): "Get in touch" with info rows (signature-shape icon tile + uppercase label + value) for office, email, phone and hours, plus a lazy-loaded Google Maps embed (keyless `maps.google.com/maps?q=…&output=embed`) in a signature-shape frame with an "Open in Google Maps ↗" caption link. If no contact details exist, the form centres on its own.

---

## 6. Motion and interaction (core to the "feel", so implement all of it)

The global easing is `cubic-bezier(0.22, 1, 0.36, 1)` (a soft expo-out) and the default duration is 0.6s. Every effect must:
- respect `prefers-reduced-motion: reduce`, which means no movement and content shown in its final state. Add a global CSS rule that shortens animations and transitions to 0.01ms.
- run pointer-driven effects only for `(hover: hover) and (pointer: fine)` and `event.pointerType === "mouse"`. Touch devices get static versions.
- animate only `transform` and `opacity` where possible, write CSS custom properties from `requestAnimationFrame`, and use passive listeners.

### 6.1 Live network background (`<canvas>`)
Nodes drift slowly and link when close, a picture of "connections". Count = `clamp(28, width*height/13000, 110)`. Node radius is 0.8–2.4px and max speed is 0.35px/frame. Nodes wrap around the edges. Node colours are mostly white with a few in the accent colour and a light tint of the secondary (pick light variants that read on `--ink`). Draw a line between nodes closer than 150px, white at alpha `(1 - d/150) * 0.22`. Nodes within 190px of the cursor get pulled gently toward it (`+0.012` velocity toward the cursor, damped above 1.6× max speed) and draw a line to it in the accent colour at alpha `(1 - d/190) * 0.55`. Cap DPR at 2, resize with `ResizeObserver`, pause when off-screen (`IntersectionObserver`) or when the tab is hidden, and draw one still frame under reduced motion.

### 6.2 Scroll reveal
Elements with `data-reveal` start at `opacity: 0; transform: translateY(16px)` and transition to their resting state once, the first time they enter the viewport (`IntersectionObserver`, rootMargin `0px 0px -10% 0px`). Stagger siblings with a `--delay` of 0.05–0.08s per index. Hide elements only once JS has added a class to `<html>`, so content stays visible if JS fails.

### 6.3 Hero entrance
Use CSS-only keyframes (no JS) so the headline paints immediately: fade + slide up 12px over 700ms, staggered 0 / 80 / 160 / 240ms across eyebrow, H1, paragraph and buttons, plus the right-hand card at 200ms. A "Scroll" label with a bouncing chevron sits at the bottom centre (hidden on mobile).

### 6.4 3D tilt card
On mouse move, rotate toward the cursor (max 6–9°, `perspective: 1100px`) and ease back to flat on leave. Smooth it with lerp or spring-like interpolation in rAF, not instant jumps. Add a glare: a radial white gradient at 28% alpha that follows the cursor and fades in on hover. Children can sit at different depths with `transform: translateZ(…)` (`transform-style: preserve-3d`). Floating badges and the hero's logo shapes sit forward.

### 6.5 Spotlight
A container tracks the cursor and writes `--spot-x` / `--spot-y` onto itself and onto each `[data-spotlight-item]` (relative to each element) inside one rAF. The visuals are pure CSS:
- **card:** a `::before` 420px radial fill of the primary at 7%, and an `::after` 1px border glow (260px radial of the secondary, masked to the border with `mask-composite: exclude`). Both fade in on container hover.
- **grid:** the hairline grid's background becomes a 240px radial of the secondary, so the dividers light up near the cursor.
- **glow:** a band-wide 520px radial of the accent at 16%.

### 6.6 Magnetic button
Primary CTAs follow the cursor by 25% of its offset from their centre, springing back on leave (stiffness ~220, damping ~18 feel).

### 6.7 Pointer parallax
Track the cursor relative to the viewport centre (-1…1), smoothed. In the hero, the logo mark's separate shapes float in front of the services card at different depths (14 / 26 / 36 SVG units, with nearer shapes moving more). Background photos in bands shift against the cursor by 10–16px, overscanned by 2rem on every side (`inset: -2rem`) so edges never show.

### 6.8 Approach steps as a live progress sequence
Show four steps in a row on desktop and as a vertical list on mobile. When the list is 35% in view (once per visit): step 1's tile pops in (scale 0.6 → 1.12 → 1, 0.5s) from a dim `--brand-soft` state to solid `--brand` with an accent icon, and an accent-coloured ring pulses outward (scale 0.85 → 1.45, opacity 0 → 0.9 → 0, 0.9s). Its title fades from 35% to full opacity. The connector line to step 2 then fills linearly (scaleX, or scaleY when stacked). This repeats every 0.75s. Filled connectors use a gradient `brand → brand-2 → highlight → brand-2 → brand` at 200% size, animated so a soft light keeps flowing along them (2.4s linear infinite). Each step shows "Step 01" in small uppercase tabular numerals below the title. Under reduced motion, show the sequence fully completed.

### 6.9 Micro-interactions
Nav underline scale-in · arrow icons translate 2–4px on hover · cards lift 4px · icon tiles swap colours · value emblems tilt · a top accent bar scales in on pillar cards · smooth anchor scrolling (only with no reduced-motion preference) · `::selection` uses the accent background with dark text.

---

## 7. Imagery ("picturisation")

- Use 4+ high-quality stock photos (Unsplash, free licence) chosen for the *themes* of each section, not literal stock clichés. RKS uses: city lights across the globe (connected network) behind the brand band, a client consultation in a bright office (About), colleagues celebrating (Commitment), and glass office towers (closing CTA). Pick equivalents that fit **[NEW BRAND NAME]**'s business.
- Photos are **never shown raw at full strength in bands.** They are blended into brand colour (`screen` or `luminosity`, 40–55% opacity, gradient-masked) so the palette dominates. Standalone photos get a brand gradient overlay and signature-shape frames.
- Optimise: WebP/AVIF with JPEG fallback via `<picture>`, explicit `width`/`height` to prevent layout shift, `loading="lazy"` below the fold, `fetchpriority="high"` only for the LCP image, and a tiny blurred placeholder or background colour while loading.
- Decorative images get `alt=""`. Meaningful ones get descriptive alt text.
- Keep an `assets/img/CREDITS.md` table: file, where used, source URL, licence, and a note that the photos are illustrative and don't depict the company's staff.
- Brand illustration comes from the logo itself: the mark as a watermark, parallax layers and a badge, the brand bar, and the custom value emblems. Don't add unrelated clip-art.

---

## 8. Page-by-page structure

Mirror this order. Adapt section names and copy to the new business. Content comes from the owner, so use clearly marked placeholders (`<!-- TODO(content) -->`) instead of inventing facts, figures, clients, testimonials, addresses or phone numbers.

**Home**
1. **Hero** (on the dark live background, full viewport height): eyebrow (what the company does), big headline (tagline), one-sentence description, primary CTA (accent, magnetic) + secondary outline CTA. On the right is a white tilting card listing the 4 core services, numbered 01–04 in small brand tiles, with an "Explore our services ↗" link and the logo shapes floating in front with parallax.
2. **Light sheet → "Why us" brand band:** headline + paragraph + 4 differentiators.
3. **Services** (on the dark background): eyebrow + heading in light text, then a 2-column grid of service cards over the live background.
4. **Closing CTA band.**

**About**
1. Page banner.
2. Light sheet → About: 7/5 split with a tilting photo, floating company badge, eyebrow + heading + 3 paragraphs. Below that, the "Company at a glance" fact box.
3. **Mission** (dark background): Vision + Mission pillar cards (2 columns), then "Our values" as a row of value-emblem cards (2 columns on phones with the odd last item spanning both, 4 on tablets, 7 or the item count on desktop).
4. Closing CTA band.

**Services**
1. Page banner.
2. **What we do** (dark background): hairline feature grid of offerings (3 columns on desktop) ending with the brand "Contact us →" cell.
3. **Services** card grid (same component as on Home).
4. Closing CTA band.

**Approach**
1. Page banner (the title can be the steps themselves, e.g. "Listen. Understand. Collaborate. Deliver.").
2. Light sheet → the animated 4-step progress sequence (keep a visually hidden H2 for screen readers), then 3 paragraphs in 3 columns below a hairline.
3. **Commitment** (dark background): a tilting photo with a brand quote card overlapping it (holding the lead statement), and paragraphs with `--brand-2` left borders in light text.
4. Closing CTA band.

**Contact**
1. Page banner.
2. Light sheet (`--surface` background) → info column + map | form card.
(No closing CTA band.)

**404:** same shell, a short message and a link home.

---

## 9. Content and copy voice

- Professional, warm, concise, outcome-focused. Short declarative headlines, often as a pair of parallel phrases (RKS: "Building Skills. Creating Opportunities.", "Listen. Understand. Collaborate. Deliver.", "Building Relationships That Last").
- Every section has an eyebrow (2–4 words) + headline (≤ 10 words) + 1–3 short paragraphs.
- CTAs are action verbs: "Connect With Us", "Explore our services", "Enquire", "Send us a message".
- Keep the copy factual: no invented statistics, awards or testimonials. Use placeholders for anything the owner hasn't supplied.

---

## 10. Accessibility, SEO and quality bar (non-negotiable)

- Semantic landmarks (`header`, `nav[aria-label]`, `main#main[tabindex=-1]`, `footer`), one H1 per page, logical heading order, and `aria-labelledby` on sections.
- Visible `:focus-visible` outlines (2px ring, 3px offset). Full keyboard support for menu, form and links. `aria-current="page"` on the active nav item. `aria-expanded`/`aria-controls` on the menu toggle. Links that open in a new tab say so to screen readers.
- Colour contrast at AA everywhere.
- Per-page `<title>` ("Page | Brand"), meta description, canonical URL, Open Graph and Twitter tags, a 1200×630 OG image (logo on `--surface` with the tagline and the 3-colour rule along the bottom), `theme-color` = primary, an SVG favicon made from the mark, Organization JSON-LD on the home page, `robots.txt` and `sitemap.xml`.
- Performance: no layout shift, fonts with `display=swap`, deferred JS, the canvas paused when not visible, and no heavy animation libraries unless one is clearly justified (vanilla JS can cover everything above). Any CDN script must have an exact pinned version.
- Responsive from 320px up with no horizontal scroll. Test at 375, 768, 1024 and 1440px.
- Check it in Chrome, Firefox and Safari, with reduced motion on and with JS disabled (content should still be readable).

---

## 11. How to proceed

1. Analyse the logo → write `tokens.css` with the palette roles, contrast notes, signature-shape utilities, the mark SVG and the brand bar. **Show the owner the derived palette, fonts and shape before building pages.**
2. Build the shell (live background, header, footer, sheet, banner) and the Home page.
3. Add the motion layer (section 6) and check reduced-motion and touch behaviour.
4. Build the remaining pages from the shared components.
5. Go through section 10 and report anything that's still open (content placeholders, form endpoint, photos to replace).
