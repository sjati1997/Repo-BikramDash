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
  legalName: "Metaxur Private Limited",
  url: "https://metaxur.info",
  logo: "assets/img/metaxur-logo.png", // black text, for light backgrounds
  logoLight: "assets/img/metaxur-logo-white.png", // white text, for dark backgrounds
  tagline: null, // TODO(content): a short tagline for the footer (hidden while null)
  description:
    "Metaxur Private Limited provides a comprehensive portfolio of professional services designed to address the evolving requirements of businesses across multiple industries.",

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
    hours: "10:00 AM – 6:00 PM", // opening hours, shown in the header, footer, contact page and CTA panels
    mapQuery: null // TODO(content): address or place name for the map embed
  },

  // TODO(content): add profiles as { label: "LinkedIn", href: "https://…" }
  social: [],

  // Used by the contact form's topic list.
  formTopics: [
    "Domestic & International Recruitment Services",
    "Healthcare & Medical Industry Services",
    "Call Center & Business Process Outsourcing Services",
    "E-Commerce & Business Operations",
    "Logistics & Supply Chain Support",
    "Digital Marketing Services",
    "Web & Software Development",
    "IT Consulting & Technology Solutions",
    "Something else"
  ]
};
