/* ==========================================================================
   contact-form.js — validation, character counter, bot checks, sending
   state, success swap and error banner for the contact form.

   FORM_ENDPOINT is the only setting. It points at this site's own PHP
   endpoint (api/contact.php), which emails each enquiry through Resend
   once RESEND_API_KEY, ADMIN_EMAIL and CONTACT_FROM_EMAIL are set
   (see .env.example).
   ========================================================================== */

const FORM_ENDPOINT = "api/contact.php";

(() => {
  const form = document.querySelector("[data-contact-form]");
  if (!form) return;

  const card = document.querySelector("[data-form-card]");
  const view = card.querySelector("[data-form-view]");
  const success = card.querySelector("[data-form-success]");
  const banner = card.querySelector("[data-form-error]");
  const bannerText = banner.querySelector("[data-form-error-text]");
  const submit = form.querySelector("[data-submit]");
  const submitLabel = submit.querySelector("[data-submit-label]");
  const counter = form.querySelector("[data-counter]");
  const message = form.querySelector("#message");
  const topic = form.querySelector("#topic");
  const MAX_LENGTH = 5000;
  const MIN_SECONDS = 3;
  const loadedAt = Date.now();
  let sending = false;

  // Topic list from content.js
  const topics = (window.SITE && window.SITE.formTopics) || [];
  if (topic && topics.length) {
    topic.innerHTML =
      `<option value="">Choose a topic</option>` +
      topics.map((t) => `<option>${t.replace(/[&<>"]/g, "")}</option>`).join("");
  }

  // "Enquire" links pass ?topic=… to preselect the matching option.
  const wanted = new URLSearchParams(window.location.search).get("topic");
  if (topic && wanted) {
    const match = Array.from(topic.options).find((o) => o.value.toLowerCase() === wanted.toLowerCase());
    if (match) topic.value = match.value;
  }

  const RULES = {
    name: (v) => (v.trim().length >= 2 ? "" : "Please enter your name."),
    email: (v) =>
      !v.trim()
        ? "Please enter your email address."
        : /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())
          ? ""
          : "Please enter a valid email address, like name@example.com.",
    phone: (v) => (!v.trim() || /^[+()\d\s-]{7,20}$/.test(v.trim()) ? "" : "Please enter a valid phone number, or leave it empty."),
    topic: (v) => (v ? "" : "Please choose what we can help you with."),
    message: (v) =>
      v.trim().length < 10
        ? "Please write a short message (at least 10 characters)."
        : v.length > MAX_LENGTH
          ? `Please keep your message under ${MAX_LENGTH.toLocaleString()} characters.`
          : ""
  };

  const fields = Object.keys(RULES)
    .map((name) => form.elements[name])
    .filter(Boolean);

  function validate(input) {
    const error = RULES[input.name](input.value);
    const wrap = input.closest(".field");
    const errorEl = document.getElementById(`${input.id}-error`);
    wrap.classList.toggle("is-invalid", Boolean(error));
    input.setAttribute("aria-invalid", String(Boolean(error)));
    if (errorEl) errorEl.querySelector("span").textContent = error;
    return !error;
  }

  // Validate on blur, then live once a field has been touched.
  fields.forEach((input) => {
    input.addEventListener("blur", () => {
      input.dataset.touched = "true";
      validate(input);
    });
    const live = () => input.dataset.touched && validate(input);
    input.addEventListener("input", live);
    input.addEventListener("change", live);
  });

  function updateCounter() {
    if (!counter || !message) return;
    const n = message.value.length;
    counter.textContent = `${n.toLocaleString()} / ${MAX_LENGTH.toLocaleString()}`;
  }

  message && message.addEventListener("input", updateCounter);
  updateCounter();

  function setSending(state) {
    sending = state;
    submit.disabled = state;
    submit.setAttribute("aria-busy", String(state));
    submitLabel.textContent = state ? "Sending…" : "Send message";
    const spinner = submit.querySelector(".spinner");
    const arrow = submit.querySelector(".icon");
    if (state && !spinner) {
      const s = document.createElement("span");
      s.className = "spinner";
      s.setAttribute("aria-hidden", "true");
      submit.prepend(s);
    } else if (!state && spinner) {
      spinner.remove();
    }
    if (arrow) arrow.style.display = state ? "none" : "";
  }

  function showError(text) {
    bannerText.textContent = text;
    banner.hidden = false;
    banner.focus();
  }

  function showSuccess() {
    view.hidden = true;
    success.hidden = false;
    success.classList.remove("swap-in");
    void success.offsetWidth;
    success.classList.add("swap-in");
    success.focus();
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (sending) return;
    banner.hidden = true;

    fields.forEach((input) => (input.dataset.touched = "true"));
    const results = fields.map(validate);
    if (results.includes(false)) {
      const firstInvalid = fields[results.indexOf(false)];
      firstInvalid.focus();
      return;
    }

    // Bots: a filled honeypot or an instant submit is accepted silently.
    const honeypot = form.elements.company_website;
    const seconds = (Date.now() - loadedAt) / 1000;
    if ((honeypot && honeypot.value) || seconds < MIN_SECONDS) {
      showSuccess();
      return;
    }

    if (!FORM_ENDPOINT) {
      showError("The contact form isn't connected yet. Please try again later.");
      return;
    }

    setSending(true);
    try {
      // URL-encoded so both the PHP endpoint and the Node server read it.
      const data = new URLSearchParams(new FormData(form));
      data.append("elapsed_seconds", String(Math.round(seconds)));
      const response = await fetch(FORM_ENDPOINT, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: data
      });
      let payload = {};
      try {
        payload = await response.json();
      } catch (_) {
        /* non-JSON reply */
      }
      if (response.ok && payload.success !== false) {
        showSuccess();
        form.reset();
        updateCounter();
      } else {
        // Server-side validation: mark the fields it rejected.
        if (payload.errors && typeof payload.errors === "object") {
          Object.entries(payload.errors).forEach(([name, text]) => {
            const input = form.elements[name];
            const errorEl = input && document.getElementById(`${input.id}-error`);
            if (!input || !errorEl) return;
            input.closest(".field").classList.add("is-invalid");
            input.setAttribute("aria-invalid", "true");
            errorEl.querySelector("span").textContent = text;
          });
        }
        showError(payload.message || "Sorry, your message couldn't be sent. Please try again in a moment.");
      }
    } catch (_) {
      showError("Sorry, your message couldn't be sent. Please check your connection and try again.");
    } finally {
      setSending(false);
    }
  });

  card.querySelector("[data-form-reset]").addEventListener("click", () => {
    success.hidden = true;
    view.hidden = false;
    view.classList.remove("swap-in");
    void view.offsetWidth;
    view.classList.add("swap-in");
    fields.forEach((input) => {
      delete input.dataset.touched;
      input.closest(".field").classList.remove("is-invalid");
      input.removeAttribute("aria-invalid");
    });
    form.elements.name.focus();
  });
})();
