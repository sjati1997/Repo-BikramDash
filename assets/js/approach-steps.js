/* ==========================================================================
   approach-steps.js — plays the four-step sequence once, when the list is
   35% in view. Each step pops in, then its connector fills toward the next
   step, every 0.75s. Under reduced motion the sequence shows completed.
   ========================================================================== */

(() => {
  const list = document.querySelector("[data-steps]");
  if (!list) return;

  const steps = Array.from(list.querySelectorAll(".step"));
  const STEP_MS = 750;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const activate = (step, index) => {
    step.classList.add("is-active");
    if (index < steps.length - 1) step.classList.add("is-linked");
  };

  if (reducedMotion || !("IntersectionObserver" in window)) {
    steps.forEach(activate);
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries[0].isIntersecting) return;
      observer.disconnect();
      steps.forEach((step, index) => window.setTimeout(() => activate(step, index), index * STEP_MS));
    },
    { threshold: 0.35 }
  );

  observer.observe(list);
})();
