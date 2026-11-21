# Organization Website Foundation

This project is the Phase 1 foundation for a production-ready Metaxur website built with plain HTML, CSS, JavaScript, and PHP-ready structure.

## Structure

- `index.html` — Homepage shell and primary landing structure
- `about.html` — Secondary page placeholder
- `services.html` — Services page placeholder
- `contact.html` — Contact page placeholder
- `css/` — Centralized styling system
- `js/` — Site behavior and motion hooks
- `data/organization.js` — Centralized organization data placeholder
- `api/contact.php` — PHP API stub for later email integration
- `config/mail.php` — Mail configuration stub
- `.env.example` — Example environment file

## Brand system

- Logo: `assets/images/metaxur-logo.png` (white-text version for dark backgrounds: `metaxur-logo-white.png`)
- Favicon: `assets/icons/favicon.png` (plus `apple-touch-icon.png` for iOS home screens)
- Orange: `#FE7620` (from the logo mark), with `#B5460B` for orange text on light backgrounds
- Black: `#0B0B0C` (from the logo wordmark)
- Warm neutrals for surfaces and borders

The palette is centralized in `css/variables.css`. Orange carries buttons, links and highlights (with black text on orange fills for contrast); black is used for the footer and dark panels.

## Local preview

Use a simple PHP server from the project root:

```bash
php -S localhost:8000
```

Then open:

```text
http://localhost:8000/index.html
```

## Phase 1 status

This phase focuses on:

- semantic HTML foundation
- CSS variables and base responsive styles
- reusable component patterns
- Metaxur logo and brand colors
- placeholder organization copy awaiting approved company details
- navigation and reveal animations
- readiness for later backend and email phases

## Notes

- Placeholder content is intentionally marked in brackets so it can be replaced with real organization information.
- The contact form and backend are not yet connected to live email delivery.
- Do not commit real secrets or live API keys.
