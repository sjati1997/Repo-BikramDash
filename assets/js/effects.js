/* ==========================================================================
   effects.js — 3D tilt, magnetic buttons, spotlight, pointer parallax.
   Pointer effects run only for a fine pointer that can hover, only for
   mouse events, and never under prefers-reduced-motion. Everything writes
   transforms or CSS custom properties from requestAnimationFrame.
   ========================================================================== */

(() => {
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!finePointer || reducedMotion) return;

  const lerp = (a, b, t) => a + (b - a) * t;
  const isMouse = (event) => event.pointerType === "mouse";

  /* ---------- 3D tilt card ----------
     data-tilt="8" sets the maximum angle in degrees. A glare layer goes
     into the element marked [data-glare] (or the tilt element itself). */
  document.querySelectorAll("[data-tilt]").forEach((el) => {
    const max = parseFloat(el.dataset.tilt) || 8;
    const glareHost = el.querySelector("[data-glare]") || el;
    const glare = document.createElement("span");
    glare.className = "tilt-glare";
    glare.setAttribute("aria-hidden", "true");
    glareHost.appendChild(glare);

    let targetX = 0;
    let targetY = 0;
    let x = 0;
    let y = 0;
    let frame = 0;

    const render = () => {
      x = lerp(x, targetX, 0.12);
      y = lerp(y, targetY, 0.12);
      el.style.transform = `perspective(1100px) rotateX(${y.toFixed(3)}deg) rotateY(${x.toFixed(3)}deg)`;
      if (Math.abs(x - targetX) > 0.01 || Math.abs(y - targetY) > 0.01) {
        frame = requestAnimationFrame(render);
      } else {
        frame = 0;
      }
    };

    const start = () => {
      if (!frame) frame = requestAnimationFrame(render);
    };

    el.addEventListener(
      "pointermove",
      (event) => {
        if (!isMouse(event)) return;
        const rect = el.getBoundingClientRect();
        const px = (event.clientX - rect.left) / rect.width;
        const py = (event.clientY - rect.top) / rect.height;
        targetX = (px - 0.5) * 2 * max;
        targetY = -(py - 0.5) * 2 * max;
        const glareRect = glareHost.getBoundingClientRect();
        glareHost.style.setProperty("--glare-x", `${(((event.clientX - glareRect.left) / glareRect.width) * 100).toFixed(1)}%`);
        glareHost.style.setProperty("--glare-y", `${(((event.clientY - glareRect.top) / glareRect.height) * 100).toFixed(1)}%`);
        el.classList.add("is-tilting");
        start();
      },
      { passive: true }
    );

    el.addEventListener("pointerleave", () => {
      targetX = 0;
      targetY = 0;
      el.classList.remove("is-tilting");
      start();
    });
  });

  /* ---------- Magnetic button ----------
     The [data-magnetic] wrapper follows the cursor by 25% of its offset,
     then springs back (stiffness 220, damping 18). */
  document.querySelectorAll("[data-magnetic]").forEach((el) => {
    const stiffness = 220;
    const damping = 18;
    let x = 0;
    let y = 0;
    let vx = 0;
    let vy = 0;
    let tx = 0;
    let ty = 0;
    let last = 0;
    let frame = 0;

    const step = (now) => {
      const dt = Math.min((now - (last || now)) / 1000, 1 / 30) || 1 / 60;
      last = now;
      vx += (stiffness * (tx - x) - damping * vx) * dt;
      vy += (stiffness * (ty - y) - damping * vy) * dt;
      x += vx * dt;
      y += vy * dt;
      el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
      const resting = Math.abs(tx - x) < 0.05 && Math.abs(ty - y) < 0.05 && Math.abs(vx) < 0.05 && Math.abs(vy) < 0.05;
      if (resting) {
        frame = 0;
        last = 0;
      } else {
        frame = requestAnimationFrame(step);
      }
    };

    const start = () => {
      if (!frame) frame = requestAnimationFrame(step);
    };

    el.addEventListener(
      "pointermove",
      (event) => {
        if (!isMouse(event)) return;
        const rect = el.getBoundingClientRect();
        // Remove the current offset so the centre is measured at rest.
        const cx = rect.left - x + rect.width / 2;
        const cy = rect.top - y + rect.height / 2;
        tx = (event.clientX - cx) * 0.25;
        ty = (event.clientY - cy) * 0.25;
        start();
      },
      { passive: true }
    );

    el.addEventListener("pointerleave", () => {
      tx = 0;
      ty = 0;
      start();
    });
  });

  /* ---------- Spotlight ----------
     [data-spotlight] writes --spot-x / --spot-y on itself and on each
     [data-spotlight-item] inside it (relative to that item), in one frame. */
  document.querySelectorAll("[data-spotlight]").forEach((container) => {
    const items = Array.from(container.querySelectorAll("[data-spotlight-item]"));
    let mx = 0;
    let my = 0;
    let frame = 0;

    const update = () => {
      frame = 0;
      const rect = container.getBoundingClientRect();
      container.style.setProperty("--spot-x", `${(mx - rect.left).toFixed(0)}px`);
      container.style.setProperty("--spot-y", `${(my - rect.top).toFixed(0)}px`);
      items.forEach((item) => {
        const r = item.getBoundingClientRect();
        item.style.setProperty("--spot-x", `${(mx - r.left).toFixed(0)}px`);
        item.style.setProperty("--spot-y", `${(my - r.top).toFixed(0)}px`);
      });
    };

    container.addEventListener(
      "pointermove",
      (event) => {
        if (!isMouse(event)) return;
        mx = event.clientX;
        my = event.clientY;
        if (!frame) frame = requestAnimationFrame(update);
      },
      { passive: true }
    );
  });

  /* ---------- Pointer parallax ----------
     Cursor position relative to the viewport centre (-1…1), smoothed.
     [data-parallax-shapes] gets --px / --py (its shapes multiply by their
     own --d depth). [data-parallax-photo] shifts against the cursor. */
  const shapeHosts = Array.from(document.querySelectorAll("[data-parallax-shapes]"));
  const photos = Array.from(document.querySelectorAll("[data-parallax-photo]"));

  if (shapeHosts.length || photos.length) {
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
        if (!isMouse(event)) return;
        tx = (event.clientX / window.innerWidth) * 2 - 1;
        ty = (event.clientY / window.innerHeight) * 2 - 1;
        if (!frame) frame = requestAnimationFrame(render);
      },
      { passive: true }
    );
  }
})();
