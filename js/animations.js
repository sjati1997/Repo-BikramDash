document.addEventListener("DOMContentLoaded", () => {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const revealItems = document.querySelectorAll(".reveal");

  // Header shadow once the page is scrolled (not motion, so it runs for everyone).
  const header = document.querySelector(".site-header");
  if (header) {
    const updateHeader = () => header.classList.toggle("is-scrolled", window.scrollY > 8);
    updateHeader();
    window.addEventListener("scroll", updateHeader, { passive: true });
  }

  if (reducedMotion) {
    revealItems.forEach((element) => element.classList.add("is-visible"));
    return;
  }

  // Stagger siblings: cards in the same grid appear one after another.
  revealItems.forEach((element) => {
    const siblings = Array.from(element.parentElement.children).filter((child) =>
      child.classList.contains("reveal")
    );
    const index = Math.min(siblings.indexOf(element), 5);
    element.style.setProperty("--reveal-delay", `${index * 100}ms`);
  });

  // Once an element has finished revealing, drop the reveal classes so its own
  // hover transitions run at their normal speed, without the reveal delay.
  const finishReveal = (element) => {
    element.classList.remove("reveal", "is-visible");
    element.removeAttribute("data-reveal");
    element.style.removeProperty("--reveal-delay");
  };

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;

        const element = entry.target;
        element.addEventListener("transitionend", function onEnd(event) {
          if (event.target === element && event.propertyName === "transform") {
            element.removeEventListener("transitionend", onEnd);
            finishReveal(element);
          }
        });
        element.classList.add("is-visible");
        observer.unobserve(element);
      });
    },
    { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
  );

  revealItems.forEach((element) => observer.observe(element));
});
