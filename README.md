# Metaxur website

Marketing site for Metaxur (metaxur.info), built with plain HTML, CSS and
vanilla JavaScript. No build step. It follows the design brief in
[SITE-STYLE-PROMPT.md](SITE-STYLE-PROMPT.md).

## Run it locally

From this folder:

```bash
php -S localhost:8000
```

Then open http://localhost:8000. Use a local server rather than opening the
files directly: the icon sprite and the contact form need one.

## Structure

```
index.html  about.html  services.html  approach.html  contact.html  404.html
favicon.svg  robots.txt  sitemap.xml  .htaccess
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

Derived from the logo; full notes and contrast measurements are in
[assets/css/tokens.css](assets/css/tokens.css).

- Orange `#FE7620` (logo), burnt orange `#B5460B`, peach `#FFB27A`, warm
  near-black `#140C07`
- Headings in Saira, body in Noto Sans
- Signature shape: the "bevel", top-left and bottom-right corners cut at 30°,
  taken from the cuts in the logo's M

## Still open

- **Content:** tagline, company description, facts on the About page,
  contact details, response time and social links (`TODO(content)`).
- **Contact form delivery:** `api/contact.php` answers "not accepting
  messages yet" until mail delivery is set up. The endpoint is the
  `FORM_ENDPOINT` constant in `assets/js/contact-form.js`.
- **Photos:** the four images in `assets/img/photos/` are abstract brand
  images. See `assets/img/CREDITS.md` to swap in real photography.
- **404 page:** `.htaccess` sets it up on Apache hosts; other hosts need
  their own setting.
- Don't commit real secrets or API keys (`.env` is ignored).
