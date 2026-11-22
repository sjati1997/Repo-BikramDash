/* ==========================================================================
   network-canvas.js — "lattice sparks".
   The fixed background draws an isometric lattice in CSS (tokens.css,
   --lattice: triangle side 48px). This canvas sends short orange sparks
   along that lattice: each travels one edge at a time and, at every
   junction, carries on straight or turns onto another of the six lattice
   directions. Lattice points near the mouse light up.
   Paused when the tab is hidden; not drawn at all under reduced motion
   (the static lattice remains).
   ========================================================================== */

(() => {
  const host = document.querySelector(".live-bg");
  if (!host) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  host.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  // Lattice geometry — must match --lattice in tokens.css.
  const L = 48; // edge length (and vertical spacing)
  const HW = 41.569; // half tile width = L·cos30°
  // Six directions: up, down, and the four 30° diagonals. Every edge is L long.
  const DIRS = [
    [0, -L], [0, L],
    [HW, -L / 2], [HW, L / 2],
    [-HW, -L / 2], [-HW, L / 2]
  ];
  const SPEED = 0.9; // px per frame
  const TRAIL = 28; // points kept per spark
  const CURSOR_R = 170;
  const COLORS = ["254,118,32", "254,118,32", "255,178,122"];

  let width = 0;
  let height = 0;
  let dpr = 1;
  let sparks = [];
  let frame = 0;
  const cursor = { x: 0, y: 0, active: false };

  const rand = (n) => Math.floor(Math.random() * n);

  // A random lattice node inside the viewport.
  function randomNode() {
    const i = rand(Math.ceil(width / HW) + 1);
    const j = rand(Math.ceil(height / L) + 1);
    return { x: i * HW, y: j * L + (i % 2 ? L / 2 : 0) };
  }

  function makeSpark() {
    const node = randomNode();
    return {
      x: node.x,
      y: node.y,
      from: { ...node },
      dir: rand(DIRS.length),
      t: Math.random(),
      trail: [],
      color: COLORS[rand(COLORS.length)]
    };
  }

  function resize() {
    const rect = host.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.round(Math.min(28, Math.max(8, (width * height) / 45000)));
    sparks = Array.from({ length: count }, makeSpark);
  }

  // Opposite direction index (so sparks never double back).
  const reverse = (d) => (d < 2 ? 1 - d : d < 4 ? d + 2 : d - 2);

  function step(spark) {
    spark.t += SPEED / L;
    if (spark.t >= 1) {
      const [dx, dy] = DIRS[spark.dir];
      spark.from = { x: spark.from.x + dx, y: spark.from.y + dy };
      spark.t -= 1;
      // Carry on straight half the time, otherwise turn (never reverse).
      if (Math.random() > 0.5) {
        let next;
        do {
          next = rand(DIRS.length);
        } while (next === reverse(spark.dir));
        spark.dir = next;
      }
      const out =
        spark.from.x < -L * 2 || spark.from.x > width + L * 2 ||
        spark.from.y < -L * 2 || spark.from.y > height + L * 2;
      if (out) Object.assign(spark, makeSpark(), { trail: [] });
    }
    const [dx, dy] = DIRS[spark.dir];
    spark.x = spark.from.x + dx * spark.t;
    spark.y = spark.from.y + dy * spark.t;
    spark.trail.push({ x: spark.x, y: spark.y });
    if (spark.trail.length > TRAIL) spark.trail.shift();
  }

  function drawCursorNodes() {
    const i0 = Math.max(0, Math.floor((cursor.x - CURSOR_R) / HW));
    const i1 = Math.ceil((cursor.x + CURSOR_R) / HW);
    for (let i = i0; i <= i1; i++) {
      const offset = i % 2 ? L / 2 : 0;
      const j0 = Math.max(0, Math.floor((cursor.y - CURSOR_R - offset) / L));
      const j1 = Math.ceil((cursor.y + CURSOR_R - offset) / L);
      for (let j = j0; j <= j1; j++) {
        const x = i * HW;
        const y = j * L + offset;
        const d = Math.hypot(cursor.x - x, cursor.y - y);
        if (d > CURSOR_R) continue;
        const a = (1 - d / CURSOR_R) * 0.8;
        ctx.fillStyle = `rgba(254,118,32,${a.toFixed(3)})`;
        // A tiny rhombus (cube face) at each lit node
        ctx.beginPath();
        ctx.moveTo(x, y - 2.5);
        ctx.lineTo(x + 4, y);
        ctx.lineTo(x, y + 2.5);
        ctx.lineTo(x - 4, y);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    if (cursor.active) drawCursorNodes();

    ctx.lineCap = "round";
    ctx.lineWidth = 1.5;
    for (const spark of sparks) {
      const pts = spark.trail;
      for (let k = 1; k < pts.length; k++) {
        const alpha = (k / pts.length) * 0.75;
        ctx.strokeStyle = `rgba(${spark.color},${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(pts[k - 1].x, pts[k - 1].y);
        ctx.lineTo(pts[k].x, pts[k].y);
        ctx.stroke();
      }
      ctx.fillStyle = `rgba(${spark.color},0.95)`;
      ctx.beginPath();
      ctx.arc(spark.x, spark.y, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function loop() {
    sparks.forEach(step);
    draw();
    frame = requestAnimationFrame(loop);
  }

  function start() {
    if (frame || document.hidden) return;
    frame = requestAnimationFrame(loop);
  }

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
  }

  new ResizeObserver(resize).observe(host);
  resize();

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
