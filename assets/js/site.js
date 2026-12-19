/* ==========================================================================
   site.js — header, footer, mobile menu, scroll reveal, contact details.
   Header, footer and nav are rendered from window.SITE (content.js), so
   they are edited in one place.
   ========================================================================== */

(() => {
  const SITE = window.SITE || {};
  // Resolve site paths from this script's location (assets/js/site.js), so
  // the shared header and footer also work on the 404 page at any URL depth.
  const ROOT = new URL("../../", document.currentScript ? document.currentScript.src : window.location.href);
  const at = (path) => (/^(https?:|mailto:|tel:|#)/.test(path) ? path : new URL(path, ROOT).href);
  const SPRITE = at("assets/img/icons.svg");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const esc = (value) =>
    String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  const icon = (id, cls = "") =>
    `<svg class="icon ${cls}" aria-hidden="true" focusable="false"><use href="${SPRITE}#${id}"></use></svg>`;

  const currentPage = (() => {
    const file = window.location.pathname.split("/").pop();
    return file === "" ? "index.html" : file;
  })();

  const isCurrent = (href) => href === currentPage;
  const contact = SITE.contact || {};

  /* Contact rows shared by the footer and the contact page.
     Any field that is null is left out. */
  const CONTACT_ROWS = [
    { key: "address", icon: "map-pin", label: "Office", render: (v) => esc(v) },
    { key: "email", icon: "mail", label: "Email", render: (v) => `<a href="mailto:${esc(v)}">${esc(v)}</a>` },
    {
      key: "phone",
      icon: "phone",
      label: "Phone",
      // One number or a list; each becomes its own tap-to-call link.
      render: (v) =>
        []
          .concat(v)
          .map((n) => `<a href="tel:${esc(String(n).replace(/[^+\d]/g, ""))}">${esc(n)}</a>`)
          .join('<span class="sep" aria-hidden="true"> / </span>')
    },
    { key: "website", icon: "globe", label: "Website", render: (v) => `<a href="${esc(v)}">${esc(v.replace(/^https?:\/\//, ""))}</a>` },
    { key: "hours", icon: "clock", label: "Hours", render: (v) => esc(v) }
  ];

  /* ---------- Header ---------- */

  function renderHeader() {
    const header = document.getElementById("site-header");
    if (!header) return;

    const nav = SITE.nav || [];
    const cta = SITE.cta || { label: "Contact us", href: "contact.html" };
    const current = (href) => (isCurrent(href) ? ' aria-current="page"' : "");

    header.innerHTML = `
      <div class="container header-inner">
        <a class="header-logo" href="${at("index.html")}" aria-label="${esc(SITE.name || "Home")} — home">
          <img class="logo-light" src="${esc(at(SITE.logoLight || SITE.logo))}" alt="${esc(SITE.name || "")}" width="1031" height="206" />
          <img class="logo-dark" src="${esc(at(SITE.logo))}" alt="" width="1031" height="206" />
        </a>
        <nav class="nav-desktop" aria-label="Main">
          <ul>
            ${nav.map((item) => `<li><a class="nav-link" href="${esc(at(item.href))}"${current(item.href)}>${esc(item.label)}</a></li>`).join("")}
          </ul>
        </nav>
        <div class="header-actions">
          ${contact.hours ? `<span class="header-hours">${icon("clock")}Open ${esc(contact.hours)}</span>` : ""}
          <a class="btn btn-primary btn-sm" href="${esc(at(cta.href))}">${esc(cta.label)}${icon("arrow-right")}</a>
        </div>
        <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="mobile-menu" aria-label="Open menu">
          ${icon("menu", "icon-open")}${icon("x", "icon-close")}
        </button>
      </div>
      <div class="mobile-menu" id="mobile-menu">
        <div class="mobile-menu-inner">
          <nav class="container" aria-label="Mobile">
            <ul>
              ${nav
                .map(
                  (item, i) =>
                    `<li style="--i:${i}"><a class="nav-link-lg" href="${esc(at(item.href))}"${current(item.href)}><span class="num" aria-hidden="true">0${i + 1}</span>${esc(item.label)}${icon("chevron-right")}</a></li>`
                )
                .join("")}
            </ul>
            <div class="mobile-menu-cta">
              ${contact.hours ? `<p class="hours-note">${icon("clock")}<span>Open ${esc(contact.hours)}</span></p>` : ""}
              <a class="btn btn-primary btn-lg btn-block" href="${esc(at(cta.href))}">${esc(cta.label)}${icon("arrow-right")}</a>
            </div>
          </nav>
        </div>
      </div>`;

    const update = () =>
      header.classList.toggle(
        "is-solid",
        window.scrollY > 12 || header.querySelector(".mobile-menu.is-open") !== null
      );
    header.updateSolid = update;

    setupMenu(header);
    update();
    window.addEventListener("scroll", update, { passive: true });
  }

  function setupMenu(header) {
    const toggle = header.querySelector(".menu-toggle");
    const menu = header.querySelector(".mobile-menu");
    if (!toggle || !menu) return;

    const setOpen = (open, { returnFocus = false } = {}) => {
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      menu.classList.toggle("is-open", open);
      if (header.updateSolid) header.updateSolid();
      if (open) {
        const first = menu.querySelector("a");
        // Wait for visibility to switch on before moving focus.
        window.setTimeout(() => first && first.focus(), 30);
      } else if (returnFocus) {
        toggle.focus();
      }
    };

    toggle.addEventListener("click", () => setOpen(toggle.getAttribute("aria-expanded") !== "true"));

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && menu.classList.contains("is-open")) {
        setOpen(false, { returnFocus: true });
      }
    });

    const desktop = window.matchMedia("(min-width: 1024px)");
    desktop.addEventListener("change", (event) => {
      if (event.matches) setOpen(false);
    });
  }

  /* ---------- Footer ---------- */

  function renderFooter() {
    const footer = document.getElementById("site-footer");
    if (!footer) return;

    const nav = SITE.nav || [];
    const social = SITE.social || [];
    const rows = CONTACT_ROWS.filter((row) => contact[row.key]);

    const heading = (text) => `<p class="footer-heading"><span class="marker" aria-hidden="true"></span>${text}</p>`;

    footer.innerHTML = `
      <div class="container footer-main">
        <div class="footer-brand">
          <a class="footer-logo" href="${at("index.html")}" aria-label="${esc(SITE.name || "Home")} — home">
            <img src="${esc(at(SITE.logoLight || SITE.logo))}" alt="${esc(SITE.name || "")}" width="1031" height="206" loading="lazy" />
          </a>
          ${SITE.tagline ? `<p class="footer-tagline">${esc(SITE.tagline)}</p>` : ""}
          <a class="btn btn-accent footer-cta" href="${at("contact.html")}">Send us a message${icon("arrow-right")}</a>
          ${
            social.length
              ? `<ul class="footer-social">${social
                  .map(
                    (s) =>
                      `<li><a href="${esc(s.href)}" target="_blank" rel="noopener" aria-label="${esc(s.label)} (opens in a new tab)">${icon(s.icon || s.label.toLowerCase())}</a></li>`
                  )
                  .join("")}</ul>`
              : ""
          }
        </div>
        <nav class="footer-explore" aria-label="Footer">
          ${heading("Explore")}
          <ul class="footer-links">
            ${nav.map((item) => `<li><a href="${esc(at(item.href))}">${esc(item.label)}</a></li>`).join("")}
          </ul>
        </nav>
        <div class="footer-contact">
          ${heading("Contact")}
          ${
            rows.length
              ? `<ul class="footer-contact-list">${rows
                  .map((row) => `<li>${icon(row.icon)}<span><span class="visually-hidden">${row.label}: </span>${row.render(contact[row.key])}</span></li>`)
                  .join("")}</ul>`
              : ""
          }
        </div>
      </div>
      <div class="container">
        <div class="footer-bottom">
          <p>© <span data-year></span> ${esc(SITE.legalName || SITE.name || "")}. All rights reserved.</p>
          <a href="#top">Back to top ${icon("arrow-up", "icon-sm")}</a>
        </div>
      </div>
      <p class="footer-wordmark" aria-hidden="true">METAXUR</p>`;
  }

  /* ---------- Contact page details ---------- */

  function renderContactInfo() {
    const layout = document.querySelector("[data-contact-layout]");
    if (!layout) return;

    const list = layout.querySelector("[data-contact-rows]");
    const rows = CONTACT_ROWS.filter((row) => row.key !== "website" && contact[row.key]);

    if (!rows.length) {
      layout.classList.add("is-form-only");
      return;
    }

    if (list) {
      list.innerHTML = rows
        .map(
          (row) => `
          <li class="info-row">
            <span class="icon-tile icon-tile--sm bevel-sm">${icon(row.icon)}</span>
            <div><p class="info-label">${row.label}</p><p class="info-value">${row.render(contact[row.key])}</p></div>
          </li>`
        )
        .join("");
    }

    const map = layout.querySelector("[data-map]");
    if (map && contact.mapQuery) {
      const q = encodeURIComponent(contact.mapQuery);
      map.hidden = false;
      map.innerHTML = `
        <div class="frame bevel">
          <iframe title="Map showing ${esc(contact.mapQuery)}" src="https://maps.google.com/maps?q=${q}&output=embed" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>
        </div>
        <a class="link-arrow" href="https://www.google.com/maps/search/?api=1&query=${q}" target="_blank" rel="noopener">Open in Google Maps${icon("arrow-up-right")}<span class="visually-hidden"> (opens in a new tab)</span></a>`;
    }
  }

  /* ---------- Scroll reveal ---------- */

  function setupReveal() {
    const items = Array.from(document.querySelectorAll("[data-reveal]"));
    if (!items.length) return;

    if (reducedMotion || !("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("is-revealed"));
      return;
    }

    // Stagger siblings that reveal together.
    items.forEach((el) => {
      const siblings = Array.from(el.parentElement.children).filter((c) => c.hasAttribute("data-reveal"));
      const index = Math.min(siblings.indexOf(el), 6);
      if (index > 0) el.style.setProperty("--delay", `${(index * 0.07).toFixed(2)}s`);
    });

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-revealed");
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -10% 0px" }
    );

    items.forEach((el) => observer.observe(el));
  }

  /* ---------- Opening hours notes on the pages ---------- */

  function renderHours() {
    document.querySelectorAll("[data-hours]").forEach((note) => {
      const text = note.querySelector("[data-hours-text]");
      if (!contact.hours) {
        note.hidden = true;
        return;
      }
      if (text) text.textContent = contact.hours;
    });
  }

  /* ---------- Init ---------- */

  renderHeader();
  renderFooter();
  renderContactInfo();
  renderHours();
  document.querySelectorAll("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));
  setupReveal();
})();
