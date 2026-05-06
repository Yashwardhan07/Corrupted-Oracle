import { noiseOverlay } from "./noise";

const API_BASE = "/api";

let chaosLevel = 0;
const MAX_CHAOS = 5;
const history: Array<{ q: string; a: string }> = [];

// Boot the noise overlay immediately — always on
noiseOverlay.enable();

const el = {
  input:           document.getElementById("questionInput") as HTMLTextAreaElement,
  btn:             document.getElementById("consultBtn") as HTMLButtonElement,
  malfunctionBtn:  document.getElementById("malfunctionBtn") as HTMLButtonElement,
  loading:         document.getElementById("loadingMsg") as HTMLElement,
  error:           document.getElementById("errorMsg") as HTMLElement,
  prophecySection: document.getElementById("prophecySection") as HTMLElement,
  prophecyText:    document.getElementById("prophecyText") as HTMLElement,
  historySection:  document.getElementById("historySection") as HTMLElement,
  historyList:     document.getElementById("historyList") as HTMLElement,
  chaosCounter:    document.getElementById("chaosCounter") as HTMLElement,
  oracleTitle:     document.getElementById("oracleTitle") as HTMLElement,
  glitchOverlay:   document.getElementById("glitchOverlay") as HTMLElement,
  orb:             document.getElementById("cursorOrb") as HTMLElement,
  canvas:          document.getElementById("particleCanvas") as HTMLCanvasElement,
};

/* ═══════════════════════════════════════════════
   PARTICLE TRAIL — canvas-based, performance-first
═══════════════════════════════════════════════ */
const ctx = el.canvas.getContext("2d")!;

// Palette: neon purple, green, red, cyan, white
const PARTICLE_COLORS = [
  [191, 95, 255],   // purple
  [57, 255, 20],    // green
  [255, 34, 68],    // red
  [0, 220, 255],    // cyan
  [255, 200, 255],  // soft white-pink
];

interface Particle {
  x: number; y: number;
  vx: number; vy: number;
  size: number;
  life: number;       // 1 → 0
  decay: number;      // life reduction per frame
  r: number; g: number; b: number;
}

const particles: Particle[] = [];
const MAX_PARTICLES = 120;

function resizeCanvas() {
  el.canvas.width  = window.innerWidth;
  el.canvas.height = window.innerHeight;
}

resizeCanvas();
window.addEventListener("resize", resizeCanvas);

function spawnParticles(x: number, y: number, count = 3) {
  for (let i = 0; i < count; i++) {
    if (particles.length >= MAX_PARTICLES) particles.shift();
    const col = PARTICLE_COLORS[Math.floor(Math.random() * PARTICLE_COLORS.length)];
    const angle  = Math.random() * Math.PI * 2;
    const speed  = 0.4 + Math.random() * 1.6 * (1 + chaosLevel * 0.2);
    particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 0.3,  // slight upward bias
      size: 2 + Math.random() * 3.5,
      life: 1,
      decay: 0.018 + Math.random() * 0.022,
      r: col[0], g: col[1], b: col[2],
    });
  }
}

function drawParticles() {
  ctx.clearRect(0, 0, el.canvas.width, el.canvas.height);

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x  += p.vx;
    p.y  += p.vy;
    p.vy += 0.04;   // gravity
    p.vx *= 0.98;   // drag
    p.life -= p.decay;

    if (p.life <= 0) { particles.splice(i, 1); continue; }

    const alpha = p.life;
    ctx.save();
    ctx.shadowBlur  = 10 + (1 - p.life) * 6;
    ctx.shadowColor = `rgba(${p.r},${p.g},${p.b},${alpha})`;
    ctx.globalAlpha = alpha;
    ctx.fillStyle   = `rgba(${p.r},${p.g},${p.b},${alpha})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  requestAnimationFrame(drawParticles);
}

drawParticles();

/* ═══════════════════════════════════════════════
   CURSOR ORB — lagging mouse follower with jitter
═══════════════════════════════════════════════ */
let mouseX = window.innerWidth / 2;
let mouseY = window.innerHeight / 2;
let orbX = mouseX;
let orbY = mouseY;
let prevOrbX = mouseX;
let prevOrbY = mouseY;
const LAG = 0.07;
const JITTER_RANGE = 1.8;
let orbGlitching = false;

// Track how fast the cursor is moving for particle spawn rate
let lastSpawnX = mouseX;
let lastSpawnY = mouseY;

document.addEventListener("mousemove", (e) => {
  mouseX = e.clientX;
  mouseY = e.clientY;
});

function lerpOrb() {
  const jitterScale = 1 + chaosLevel * 0.6;
  const jx = (Math.random() * 2 - 1) * JITTER_RANGE * jitterScale;
  const jy = (Math.random() * 2 - 1) * JITTER_RANGE * jitterScale;

  prevOrbX = orbX;
  prevOrbY = orbY;
  orbX += (mouseX - orbX) * LAG + jx;
  orbY += (mouseY - orbY) * LAG + jy;

  if (!orbGlitching) {
    el.orb.style.left = `${orbX}px`;
    el.orb.style.top  = `${orbY}px`;
  }

  // Spawn particles along movement path
  const dx = orbX - lastSpawnX;
  const dy = orbY - lastSpawnY;
  const dist = Math.sqrt(dx * dx + dy * dy);
  if (dist > 4) {
    const count = Math.min(3, 1 + Math.floor(dist / 10));
    spawnParticles(orbX, orbY, count);
    lastSpawnX = orbX;
    lastSpawnY = orbY;
  }

  requestAnimationFrame(lerpOrb);
}

lerpOrb();

/* ─── Ghost cursor clone ─── */
function spawnGhostCursor() {
  const ghost = document.createElement("div");
  ghost.className = "cursor-ghost";
  const size = 16 + Math.random() * 14;
  ghost.style.cssText = `
    left: ${orbX}px;
    top: ${orbY}px;
    width: ${size}px;
    height: ${size}px;
    background: radial-gradient(circle at 40% 40%,
      #e8aaff 0%, #bf5fff 35%, rgba(57,255,20,0.4) 70%, transparent 100%);
    box-shadow:
      0 0 6px 2px #bf5fff,
      0 0 14px 3px rgba(191,95,255,0.5),
      0 0 30px 6px rgba(57,255,20,0.2);
  `;
  document.body.appendChild(ghost);
  // Also burst a few extra particles from this position
  spawnParticles(orbX, orbY, 6 + Math.floor(Math.random() * 5));

  setTimeout(() => ghost.remove(), 520);
}

function scheduleGhostCursor() {
  const delay = 2500 + Math.random() * 5500 - chaosLevel * 300;
  setTimeout(() => {
    spawnGhostCursor();
    scheduleGhostCursor();
  }, Math.max(800, delay));
}

scheduleGhostCursor();

/* ─── Orb glitch jump ─── */
function scheduleOrbGlitch() {
  const delay = 3000 + Math.random() * 7000 - chaosLevel * 400;
  setTimeout(() => {
    if (orbGlitching) { scheduleOrbGlitch(); return; }
    orbGlitching = true;

    const jx = (Math.random() * 2 - 1) * 60;
    const jy = (Math.random() * 2 - 1) * 60;
    el.orb.style.left = `${orbX + jx}px`;
    el.orb.style.top  = `${orbY + jy}px`;
    el.orb.classList.add("glitch-jump");
    spawnParticles(orbX + jx, orbY + jy, 10);

    setTimeout(() => {
      el.orb.classList.remove("glitch-jump");
      orbGlitching = false;
      scheduleOrbGlitch();
    }, 140);
  }, delay);
}

scheduleOrbGlitch();

/* ═══════════════════════════════════════════════
   GLITCHY POPUP MESSAGES
═══════════════════════════════════════════════ */
const POPUP_MESSAGES = [
  "You should not be here",
  "System breach detected",
  "Memory corruption: 0xff",
  "WHO ARE YOU",
  "The void is watching",
  "ERROR: soul not found",
  "Temporal anomaly active",
  "Do not trust the oracle",
  "Exit now. Exit NOW.",
  "Signal lost ▓▓▓░░░░",
  "I see you",
  "[REDACTED] has found you",
  "Consciousness overflow",
  "YOUR DATA IS MINE",
  "Reality.exe has stopped",
  "̴̷͓̥D̴̡̩a̴̛t̷̪̀a̵̝ ̵͙̒c̵̪̽o̷̠̒r̷̢̈r̷͇̀u̵͙̓p̸̻̄t̸̫̽",
];

const POPUP_STYLES = [
  { color: "#ff2244", borderColor: "rgba(255,34,68,0.4)", bg: "rgba(255,34,68,0.06)" },
  { color: "#bf5fff", borderColor: "rgba(191,95,255,0.4)", bg: "rgba(191,95,255,0.06)" },
  { color: "#39ff14", borderColor: "rgba(57,255,20,0.4)",  bg: "rgba(57,255,20,0.06)" },
  { color: "#00dcff", borderColor: "rgba(0,220,255,0.4)",  bg: "rgba(0,220,255,0.06)" },
];

let popupsEnabled = true;

function spawnPopup() {
  if (!popupsEnabled) return;

  const msg   = POPUP_MESSAGES[Math.floor(Math.random() * POPUP_MESSAGES.length)];
  const style = POPUP_STYLES[Math.floor(Math.random() * POPUP_STYLES.length)];
  const dur   = (2.2 + Math.random() * 1.8).toFixed(2) + "s";

  // Random position — keep within viewport with padding
  const padX = 180, padY = 60;
  const x = padX + Math.random() * (window.innerWidth  - padX * 2);
  const y = padY + Math.random() * (window.innerHeight - padY * 2);

  const popup = document.createElement("div");
  popup.className = "glitch-popup";
  popup.setAttribute("data-text", msg);
  popup.textContent = msg;
  popup.style.cssText = `
    left: ${x}px;
    top: ${y}px;
    color: ${style.color};
    border-color: ${style.borderColor};
    background: ${style.bg};
    text-shadow: 0 0 8px ${style.color};
    --popup-dur: ${dur};
  `;

  document.body.appendChild(popup);

  // Remove after animation finishes
  const durationMs = parseFloat(dur) * 1000;
  setTimeout(() => popup.remove(), durationMs + 50);
}

function schedulePopup() {
  // Base interval: 5-14s, shrinks with chaos
  const delay = 5000 + Math.random() * 9000 - chaosLevel * 600;
  setTimeout(() => {
    spawnPopup();
    // Sometimes fire two in quick succession
    if (Math.random() < 0.3) {
      setTimeout(spawnPopup, 400 + Math.random() * 600);
    }
    schedulePopup();
  }, Math.max(1500, delay));
}

// Start after a brief pause so first load isn't immediately overwhelming
setTimeout(schedulePopup, 4000);

/* ═══════════════════════════════════════════════
   FULLSCREEN GLITCH EFFECT
═══════════════════════════════════════════════ */
let glitchActive = false;

function triggerFullscreenGlitch() {
  if (glitchActive) return;
  glitchActive = true;

  el.glitchOverlay.classList.add("active");
  document.body.classList.remove("screen-shake");
  void document.body.offsetWidth;
  document.body.classList.add("screen-shake");
  el.orb.classList.add("glitch-jump");

  // Burst particles at random spots during glitch
  for (let i = 0; i < 4; i++) {
    setTimeout(() => {
      spawnParticles(
        Math.random() * window.innerWidth,
        Math.random() * window.innerHeight,
        8
      );
    }, i * 100);
  }

  setTimeout(() => {
    el.glitchOverlay.classList.remove("active");
    document.body.classList.remove("screen-shake");
    el.orb.classList.remove("glitch-jump");
    glitchActive = false;
  }, 520);
}

el.malfunctionBtn.addEventListener("click", () => {
  triggerFullscreenGlitch();
  spawnPopup(); // always show a popup on manual malfunction
});

/* ═══════════════════════════════════════════════
   PROGRESSIVE UI DECAY
═══════════════════════════════════════════════ */
function applyDecay() {
  const ratio = chaosLevel / MAX_CHAOS;
  const root  = document.documentElement;

  const r = Math.min(255, 10 + Math.floor(ratio * 40));
  root.style.setProperty("--bg-r", String(r));
  root.style.setProperty("--bg-g", "0");
  root.style.setProperty("--bg-b", "0");
  root.style.setProperty("--scanline-opacity", String(0.06 + ratio * 0.22));

  // Scale noise and scanline intensity with chaos level
  noiseOverlay.setIntensity(0.06 + ratio * 0.22);
  noiseOverlay.setScanlineIntensity(0.4 + ratio * 0.6);

  const bars = "█".repeat(chaosLevel) + "░".repeat(MAX_CHAOS - chaosLevel);
  el.chaosCounter.textContent = `[CHAOS LEVEL: ${chaosLevel}/${MAX_CHAOS} ${bars}]`;
  el.chaosCounter.style.display = "block";

  document.body.className = chaosLevel >= 4 ? `chaos-${chaosLevel}` : "";

  setTimeout(triggerFullscreenGlitch, 120);
  // Also fire a popup immediately after each query
  setTimeout(spawnPopup, 300);

  if (chaosLevel >= 2) startDriftLoop(ratio);
}

let driftTimer: ReturnType<typeof setInterval> | null = null;

function startDriftLoop(ratio: number) {
  if (driftTimer) clearInterval(driftTimer);
  driftTimer = setInterval(() => {
    const d = ratio * 5;
    document.documentElement.style.setProperty("--drift",      (Math.random() * d * 2 - d).toFixed(1) + "px");
    document.documentElement.style.setProperty("--font-skew",  (Math.random() * ratio * 2 - ratio).toFixed(2) + "deg");
  }, 600 + Math.random() * 500);
}

/* ═══════════════════════════════════════════════
   PROPHECY TYPEOUT
═══════════════════════════════════════════════ */
function displayProphecy(text: string) {
  const p = el.prophecyText;
  p.textContent = "";
  p.setAttribute("data-text", "");
  p.classList.add("glitching");

  let i = 0;
  const typeNext = () => {
    if (i < text.length) {
      const visible = text.slice(0, i + 1);
      p.textContent = visible;
      p.setAttribute("data-text", visible);
      i++;
      setTimeout(typeNext, 22 + Math.random() * 28);
    } else {
      setTimeout(() => {
        p.classList.remove("glitching");
        if (chaosLevel >= 2) scheduleOccasionalGlitch();
      }, 2400);
    }
  };
  typeNext();
}

function scheduleOccasionalGlitch() {
  const delay = 3500 + Math.random() * 5000;
  setTimeout(() => {
    el.prophecyText.classList.add("glitching");
    const dur = 250 + chaosLevel * 180;
    setTimeout(() => el.prophecyText.classList.remove("glitching"), dur);
    if (chaosLevel >= 2) scheduleOccasionalGlitch();
  }, delay);
}

/* ═══════════════════════════════════════════════
   HISTORY
═══════════════════════════════════════════════ */
function renderHistory() {
  el.historyList.innerHTML = "";
  const recent = [...history].reverse().slice(0, 4);
  for (const item of recent) {
    const div = document.createElement("div");
    div.className = "history-item";
    div.innerHTML = `<div class="q">&gt; ${trunc(item.q, 65)}</div><div class="a">∷ ${trunc(item.a, 90)}</div>`;
    el.historyList.appendChild(div);
  }
  if (history.length > 0) el.historySection.classList.add("visible");
}

function trunc(s: string, len: number) {
  return s.length > len ? s.slice(0, len) + "…" : s;
}

/* ═══════════════════════════════════════════════
   ORACLE QUERY
═══════════════════════════════════════════════ */
async function consultOracle() {
  const question = el.input.value.trim();
  if (!question) { el.input.focus(); return; }

  el.btn.disabled = true;
  el.btn.textContent = "⟁ ACCESSING THE VOID...";
  el.loading.classList.add("active");
  el.error.classList.remove("visible");
  el.error.textContent = "";

  try {
    const res = await fetch(`${API_BASE}/oracle`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question }),
    });

    if (!res.ok) throw new Error(`[ERR ${res.status}] THE ORACLE REJECTS YOUR QUERY`);

    const data = (await res.json()) as { prophecy?: string; error?: string };
    const prophecy = data.prophecy ?? "[DATA_CORRUPT: No transmission received]";

    chaosLevel = Math.min(chaosLevel + 1, MAX_CHAOS);
    history.push({ q: question, a: prophecy });
    el.input.value = "";

    applyDecay();
    el.prophecySection.classList.add("visible");
    displayProphecy(prophecy);
    renderHistory();
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "THE ORACLE HAS MALFUNCTIONED";
    el.error.textContent = `[ERROR] ${msg}`;
    el.error.classList.add("visible");
  } finally {
    el.btn.disabled = false;
    el.btn.textContent = "⟁ CONSULT THE ORACLE";
    el.loading.classList.remove("active");
  }
}

/* ═══════════════════════════════════════════════
   EVENTS
═══════════════════════════════════════════════ */
el.btn.addEventListener("click", consultOracle);
el.input.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) consultOracle();
});

// Boot sequence
setTimeout(() => {
  triggerFullscreenGlitch();
  spawnParticles(window.innerWidth / 2, window.innerHeight / 2, 20);
  el.oracleTitle.style.textShadow = "4px 0 #ff004090, -4px 0 #00ffff70, 0 0 20px rgba(191,95,255,0.8)";
  setTimeout(() => { el.oracleTitle.style.textShadow = ""; }, 600);
}, 800);
