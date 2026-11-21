/* ==========================================================================
   network-canvas.js — drifting nodes that link when close, drawn on the
   fixed live background. Nodes near the mouse are pulled gently toward it
   and link to it in peach. Paused when hidden; one still frame under
   reduced motion.
   ========================================================================== */

(() => {
  const host = document.querySelector(".live-bg");
  if (!host) return;

  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  host.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  const MAX_SPEED = 0.35;
  const LINK_DIST = 150;
  const CURSOR_DIST = 190;
  // Mostly white, a few peach (--highlight) and light orange — all read on --ink.
  const COLORS = [
    "255,255,255", "255,255,255", "255,255,255", "255,255,255", "255,255,255",
    "255,178,122",
    "255,206,170"
  ];

  let width = 0;
  let height = 0;
  let dpr = 1;
  let nodes = [];
  let frame = 0;
  let visible = true;
  const cursor = { x: 0, y: 0, active: false };

  const rand = (min, max) => min + Math.random() * (max - min);

  function makeNodes() {
    const count = Math.round(Math.min(110, Math.max(28, (width * height) / 13000)));
    nodes = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: rand(-MAX_SPEED, MAX_SPEED),
      vy: rand(-MAX_SPEED, MAX_SPEED),
      r: rand(0.8, 2.4),
      c: COLORS[Math.floor(Math.random() * COLORS.length)]
    }));
  }

  function resize() {
    const rect = host.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    makeNodes();
    if (reducedMotion) draw();
  }

  function step() {
    for (const n of nodes) {
      if (cursor.active) {
        const dx = cursor.x - n.x;
        const dy = cursor.y - n.y;
        const d = Math.hypot(dx, dy);
        if (d < CURSOR_DIST && d > 0.5) {
          n.vx += (dx / d) * 0.012;
          n.vy += (dy / d) * 0.012;
        }
      }
      const speed = Math.hypot(n.vx, n.vy);
      if (speed > MAX_SPEED * 1.6) {
        n.vx *= 0.96;
        n.vy *= 0.96;
      }
      n.x += n.vx;
      n.y += n.vy;
      if (n.x < -10) n.x = width + 10;
      else if (n.x > width + 10) n.x = -10;
      if (n.y < -10) n.y = height + 10;
      else if (n.y > height + 10) n.y = -10;
    }
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);

    ctx.lineWidth = 1;
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        if (Math.abs(dx) > LINK_DIST || Math.abs(dy) > LINK_DIST) continue;
        const d = Math.hypot(dx, dy);
        if (d < LINK_DIST) {
          ctx.strokeStyle = `rgba(255,255,255,${((1 - d / LINK_DIST) * 0.22).toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }

    if (cursor.active) {
      for (const n of nodes) {
        const d = Math.hypot(cursor.x - n.x, cursor.y - n.y);
        if (d < CURSOR_DIST) {
          ctx.strokeStyle = `rgba(255,178,122,${((1 - d / CURSOR_DIST) * 0.55).toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(n.x, n.y);
          ctx.lineTo(cursor.x, cursor.y);
          ctx.stroke();
        }
      }
    }

    for (const n of nodes) {
      ctx.fillStyle = `rgba(${n.c},0.85)`;
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function loop() {
    step();
    draw();
    frame = requestAnimationFrame(loop);
  }

  function start() {
    if (reducedMotion || frame || !visible || document.hidden) return;
    frame = requestAnimationFrame(loop);
  }

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
  }

  new ResizeObserver(resize).observe(host);
  resize();

  if (reducedMotion) {
    draw();
    return;
  }

  // The layer is fixed, so it is "off-screen" only if hidden by layout; still
  // observe it to honour the brief and to stop if it is ever display:none.
  new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting;
    visible ? start() : stop();
  }).observe(host);

  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));

  if (finePointer) {
    window.addEventListener(
      "pointermove",
      (event) => {
        if (event.pointerType !== "mouse") return;
        cursor.x = event.clientX;
        cursor.y = event.clientY;
        cursor.active = true;
      },
      { passive: true }
    );
    document.documentElement.addEventListener("pointerleave", () => (cursor.active = false));
  }

  start();
})();
