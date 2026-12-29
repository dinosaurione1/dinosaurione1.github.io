// Draws the shimmering pixel picture. It spells out the blog name
// from the <h1> in index.html, so there is nothing to change here.
const root = document.documentElement;
const canvas = document.querySelector(".pixels");
const lessMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

if (canvas) {
  const ctx = canvas.getContext("2d");
  const name = (canvas.dataset.text || document.querySelector("h1").textContent).trim().toUpperCase();
  let cols, rows, size, letters, time = 0, pointer = null;

  const hash = (x, y, z = 0) => {
    const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
    return n - Math.floor(n);
  };
  const smooth = (t) => t * t * (3 - 2 * t);
  const noise = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    const u = smooth(x - xi), v = smooth(y - yi);
    const top = hash(xi, yi) * (1 - u) + hash(xi + 1, yi) * u;
    const low = hash(xi, yi + 1) * (1 - u) + hash(xi + 1, yi + 1) * u;
    return top * (1 - v) + low * v;
  };

  // Split long names over several lines, then find which cells the letters cover.
  function readLetters() {
    const lines = [];
    for (const word of name.split(/\s+/)) {
      const last = lines[lines.length - 1];
      if (last && (last + " " + word).length <= 10) lines[lines.length - 1] = last + " " + word;
      else lines.push(word);
    }
    const c = document.createElement("canvas");
    c.width = cols; c.height = rows;
    const t = c.getContext("2d", { willReadFrequently: true });
    const font = (px) => `700 ${px}px Saira, sans-serif`;
    let px = Math.floor((rows * 0.72) / lines.length);
    t.font = font(px);
    const widest = Math.max(...lines.map((l) => t.measureText(l).width));
    px = Math.max(6, Math.floor(Math.min(px, (px * cols * 0.88) / widest)));
    t.font = font(px);
    t.textAlign = "center";
    t.textBaseline = "alphabetic";
    lines.forEach((l, i) => t.fillText(l, cols / 2, rows / 2 + (i - (lines.length - 1) / 2) * px * 0.95 + px * 0.35));
    const data = t.getImageData(0, 0, cols, rows).data;
    letters = (x, y) => data[(y * cols + x) * 4 + 3] > 110;
  }

  function resize() {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = canvas.clientWidth * ratio;
    canvas.height = canvas.clientHeight * ratio;
    cols = canvas.clientWidth < 500 ? 72 : 104;
    size = canvas.width / cols;
    rows = Math.floor(canvas.height / size);
    readLetters();
    draw();
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const gap = Math.max(1, size * 0.14);
    const tick = Math.floor(time * 2);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const cloud = noise(x / 15 + time * 0.22, y / 8 - time * 0.07) * 0.7 + noise(x / 5 - time * 0.15, y / 4) * 0.3;
        const edge = Math.min(y, rows - 1 - y) / (rows * 0.3);
        const near = pointer ? Math.max(0, 1 - Math.hypot(x - pointer.x, y - pointer.y) / 9) : 0;
        const letter = letters(x, y);
        const grain = hash(x, y, near ? tick : 0);
        if (letter ? near * 0.7 > grain : edge + cloud - 0.45 < grain + near) continue;
        if (letter) ctx.fillStyle = `rgb(250 253 248 / ${0.9 + grain * 0.1})`;
        else {
          const m = Math.min(1, Math.max(0, (cloud - 0.25) * 2));
          ctx.fillStyle = `rgb(${20 + 130 * m} ${62 + 100 * m} ${78 + 92 * m} / ${0.5 + grain * 0.25})`;
        }
        ctx.fillRect(x * size, y * size, size - gap, size - gap);
      }
    }
  }

  canvas.addEventListener("pointermove", (e) => {
    const box = canvas.getBoundingClientRect();
    pointer = { x: ((e.clientX - box.left) / box.width) * cols, y: ((e.clientY - box.top) / box.height) * rows };
  });
  canvas.addEventListener("pointerleave", () => { pointer = null; });
  new ResizeObserver(resize).observe(canvas);
  document.fonts.load("700 20px Saira").then(resize);

  if (!lessMotion) {
    setInterval(() => {
      if (document.hidden || root.classList.contains("still")) return;
      time += 0.08;
      draw();
    }, 80);
  }
}

if (!lessMotion) {
  const button = document.createElement("button");
  button.className = "motion";
  button.type = "button";
  const remembered = () => { try { return localStorage.getItem("motion") === "off"; } catch { return false; } };
  const set = (off) => {
    root.classList.toggle("still", off);
    button.textContent = off ? "play motion" : "pause motion";
  };
  set(remembered());
  button.addEventListener("click", () => {
    const off = !root.classList.contains("still");
    set(off);
    try { localStorage.setItem("motion", off ? "off" : "on"); } catch {}
  });
  document.querySelector(".wrap").append(button);
}
