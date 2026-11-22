/* ==========================================================================
   Metaxur — single source of truth for shared site content.
   The header, footer, navigation and contact details on every page are
   rendered from this object by site.js. Page-specific copy lives in each
   page's HTML so it is there on first paint for search engines.

   Any contact field set to null is hidden everywhere it would appear.
   TODO(content): replace every value marked TODO with the owner's details.
   ========================================================================== */

window.SITE = {
  name: "Metaxur",
  legalName: "Metaxur", // TODO(content): registered legal name for the © line
  url: "https://metaxur.info",
  logo: "assets/img/metaxur-logo.png", // black text, for light backgrounds
  logoLight: "assets/img/metaxur-logo-white.png", // white text, for dark backgrounds
  tagline: "[Metaxur tagline]", // TODO(content)
  description:
    "[One or two sentences on what Metaxur does and who it serves.]", // TODO(content)

  nav: [
    { label: "Home", href: "index.html" },
    { label: "About", href: "about.html" },
    { label: "Services", href: "services.html" },
    { label: "Approach", href: "approach.html" },
    { label: "Contact", href: "contact.html" }
  ],

  cta: { label: "Connect with us", href: "contact.html" },

  contact: {
    address: null, // TODO(content): e.g. "Street, City, Postcode, Country"
    email: null, // TODO(content): e.g. "hello@metaxur.info"
    phone: null, // TODO(content): e.g. "+91 00000 00000"
    website: "https://metaxur.info",
    hours: null, // TODO(content): e.g. "Mon – Fri, 9:00 – 18:00 IST"
    mapQuery: null // TODO(content): address or place name for the map embed
  },

  // TODO(content): add profiles as { label: "LinkedIn", href: "https://…" }
  social: [],

  // Used by the contact form's topic list.
  formTopics: [
    "Strategy advisory",
    "Operational support",
    "Stakeholder coordination",
    "Implementation guidance",
    "Something else"
  ]
};
