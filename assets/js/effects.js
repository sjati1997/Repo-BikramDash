/* ==========================================================================
   effects.js — pointer parallax.
   The hero's mark layers ([data-parallax-shapes]) drift with the cursor at
   different depths, and band photos ([data-parallax-photo]) shift against
   it. Runs only for a fine pointer that can hover, only for mouse events,
   and never under prefers-reduced-motion. Writes CSS custom properties from
   requestAnimationFrame.
   ========================================================================== */

(() => {
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!finePointer || reducedMotion) return;

  const shapeHosts = Array.from(document.querySelectorAll("[data-parallax-shapes]"));
  const photos = Array.from(document.querySelectorAll("[data-parallax-photo]"));
  if (!shapeHosts.length && !photos.length) return;

  const lerp = (a, b, t) => a + (b - a) * t;
  let tx = 0;
  let ty = 0;
  let px = 0;
  let py = 0;
  let frame = 0;

  const render = () => {
    px = lerp(px, tx, 0.08);
    py = lerp(py, ty, 0.08);
    shapeHosts.forEach((host) => {
      host.style.setProperty("--px", px.toFixed(4));
      host.style.setProperty("--py", py.toFixed(4));
    });
    photos.forEach((photo) => {
      const range = parseFloat(photo.dataset.parallaxPhoto) || 14;
      photo.style.setProperty("--shift-x", `${(-px * range).toFixed(2)}px`);
      photo.style.setProperty("--shift-y", `${(-py * range).toFixed(2)}px`);
    });
    if (Math.abs(px - tx) > 0.001 || Math.abs(py - ty) > 0.001) {
      frame = requestAnimationFrame(render);
    } else {
      frame = 0;
    }
  };

  window.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType !== "mouse") return;
      tx = (event.clientX / window.innerWidth) * 2 - 1;
      ty = (event.clientY / window.innerHeight) * 2 - 1;
      if (!frame) frame = requestAnimationFrame(render);
    },
    { passive: true }
  );
})();
