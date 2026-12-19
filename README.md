# Metaxur website

Marketing site for Metaxur (metaxur.info), built with plain HTML, CSS and
vanilla JavaScript. No build step. It follows the design brief in
[SITE-STYLE-PROMPT.md](SITE-STYLE-PROMPT.md).

## Run it locally

With Node.js 18 or newer, from this folder:

```bash
npm start
```
python -m http.server 8000 --bind 127.0.0.1

Then open http://localhost:3000. (A PHP server also works:
`php -S localhost:8000`.)

## Deploying

The site runs two ways; use whichever your host supports.

- **Node hosts** (they look for `package.json` and run `npm start`):
  [server.js](server.js) serves the pages, returns the branded 404 page,
  keeps `.env`, `config/`, source files and `.git` private, and handles the
  contact form at `/api/contact.php`. It has no dependencies, so there is
  nothing to install, and it listens on the `PORT` the host provides.
- **PHP / Apache hosts:** upload the files; [api/contact.php](api/contact.php)
  handles the form and `.htaccess` sets the 404 page and blocks private files.

On either kind of host, set `RESEND_API_KEY`, `ADMIN_EMAIL` and
`CONTACT_FROM_EMAIL` as environment variables in the host's dashboard (see
"Contact form email" below) rather than uploading a `.env` file.

## Structure

```
index.html  about.html  services.html  approach.html  contact.html  404.html
favicon.svg  robots.txt  sitemap.xml  .htaccess
server.js  package.json   Node server for hosts that run `npm start`
assets/css/tokens.css      Brand tokens: colours, contrast rules, bevel shape, brand bar
assets/css/base.css        Reset, type scale, layout, live background, content sheet
assets/css/components.css  Header, footer, buttons, cards, bands, form, steps
assets/css/motion.css      Reveal, entrances, spotlight, step animation, reduced motion
assets/js/content.js       Shared content: name, nav, contact details, form topics
assets/js/site.js          Renders header and footer, mobile menu, scroll reveal
assets/js/effects.js       3D tilt, magnetic buttons, spotlight, parallax
assets/js/network-canvas.js  Animated network on the background
assets/js/approach-steps.js  Step sequence on the Approach page
assets/js/contact-form.js  Validation, sending and success/error states
assets/img/                Logo, icon sprite, mark, photos, OG image, CREDITS.md
api/contact.php            Contact form endpoint (not delivering mail yet)
```

## Editing content

- **Header, footer, navigation and contact details** are in
  [assets/js/content.js](assets/js/content.js). Change them once there. A
  contact field set to `null` is hidden everywhere.
- **Page copy** is in each page's HTML.
- Search for `TODO(content)` to find every placeholder that needs the owner's
  real details.

## Brand system

Everything is derived from the logo's isometric "cube" M. Full notes and
contrast measurements are in [assets/css/tokens.css](assets/css/tokens.css).

- **Colours:** orange `#FE7620` (logo), burnt orange `#B5460B`, peach
  `#FFB27A`, warm near-black `#140C07`.
- **Type:** Saira headings, IBM Plex Sans body, IBM Plex Mono labels.
- **Isometric lattice:** the 30° cube grid behind every page, with sparks
  travelling along it (`network-canvas.js`).
- **Chevron edge:** light panels, the CTA panel and the footer have the
  V-shaped edge of the M's top.
- **Bevel:** boxes with two corners cut at 30° (the ends of the M's legs).
- **Rhombus marker:** a flat cube face before every label.
- **Extrusion:** cards lift and cast a hard orange offset block on hover.

The site follows the structure and quality bar of
[SITE-STYLE-PROMPT.md](SITE-STYLE-PROMPT.md) but deliberately replaces the
reference site's signature devices (leaf corners, brand bars, tilt cards,
spotlight, network dots) with these, so it doesn't look like a copy.

## Contact form email

The form posts to `/api/contact.php`, handled by [server.js](server.js) on
Node hosts or [api/contact.php](api/contact.php) on PHP hosts. Both check
everything again on the server, quietly drops bots, limits each visitor to
5 messages per 10 minutes, and emails the enquiry through
[Resend](https://resend.com). Reply-To is set to the visitor's address.

To turn it on:

1. Create a Resend account and an API key.
2. In Resend, add and verify the `metaxur.info` domain. Resend shows DNS
   records to add at your domain registrar.
3. Copy `.env.example` to `.env` and fill in `RESEND_API_KEY`, `ADMIN_EMAIL`
   (where enquiries go) and `CONTACT_FROM_EMAIL` (e.g.
   `noreply@metaxur.info`). On hosts that support it, set these as
   environment variables instead of using a `.env` file.
4. Make sure `.env` can't be downloaded. `.htaccess` blocks it on Apache;
   on other servers, deny it there or keep it out of the public folder.

Until those values are set, the form replies "isn't accepting messages
yet" and keeps what the visitor typed. Send failures are written to the
PHP error log, without the visitor's message.

## Still open

- **Content:** tagline, company description, facts on the About page,
  contact details, response time and social links (`TODO(content)`).
- **Contact form email:** built and tested; needs the Resend key and
  addresses (see "Contact form email" above).
- **Photos:** the four images in `assets/img/photos/` are abstract brand
  images. See `assets/img/CREDITS.md` to swap in real photography.
- **404 page:** `.htaccess` sets it up on Apache hosts; other hosts need
  their own setting.
- Don't commit real secrets or API keys (`.env` is ignored).
