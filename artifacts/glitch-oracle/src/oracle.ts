const API_BASE = "/api";

let chaosLevel = 0;
const MAX_CHAOS = 5;
const history: Array<{ q: string; a: string }> = [];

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
  noiseOverlay:    document.getElementById("noiseOverlay") as HTMLElement,
  oracleTitle:     document.getElementById("oracleTitle") as HTMLElement,
  glitchOverlay:   document.getElementById("glitchOverlay") as HTMLElement,
  orb:             document.getElementById("cursorOrb") as HTMLElement,
};

/* ═══════════════════════════════════════════════
   CURSOR ORB — lagging mouse follower with jitter
═══════════════════════════════════════════════ */
let mouseX = window.innerWidth / 2;
let mouseY = window.innerHeight / 2;
let orbX = mouseX;
let orbY = mouseY;
const LAG = 0.07;        // lerp factor — lower = more lag
const JITTER_RANGE = 1.8; // base jitter magnitude

let orbGlitching = false;

document.addEventListener("mousemove", (e) => {
  mouseX = e.clientX;
  mouseY = e.clientY;
});

function lerpOrb() {
  // Add random jitter (more intense with chaos)
  const jitterScale = 1 + chaosLevel * 0.6;
  const jx = (Math.random() * 2 - 1) * JITTER_RANGE * jitterScale;
  const jy = (Math.random() * 2 - 1) * JITTER_RANGE * jitterScale;

  // Lerp toward mouse + jitter
  orbX += (mouseX - orbX) * LAG + jx;
  orbY += (mouseY - orbY) * LAG + jy;

  if (!orbGlitching) {
    el.orb.style.left = `${orbX}px`;
    el.orb.style.top  = `${orbY}px`;
  }

  requestAnimationFrame(lerpOrb);
}

lerpOrb();

// Random orb glitch jumps — teleport briefly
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

    setTimeout(() => {
      el.orb.classList.remove("glitch-jump");
      orbGlitching = false;
      scheduleOrbGlitch();
    }, 140);
  }, delay);
}

scheduleOrbGlitch();

/* ═══════════════════════════════════════════════
   FULLSCREEN GLITCH EFFECT
═══════════════════════════════════════════════ */
let glitchActive = false;

function triggerFullscreenGlitch() {
  if (glitchActive) return;
  glitchActive = true;

  // Show overlay
  el.glitchOverlay.classList.add("active");

  // Shake body
  document.body.classList.remove("screen-shake");
  void document.body.offsetWidth; // force reflow to restart animation
  document.body.classList.add("screen-shake");

  // Force orb to glitch too
  el.orb.classList.add("glitch-jump");

  setTimeout(() => {
    el.glitchOverlay.classList.remove("active");
    document.body.classList.remove("screen-shake");
    el.orb.classList.remove("glitch-jump");
    glitchActive = false;
  }, 520);
}

el.malfunctionBtn.addEventListener("click", triggerFullscreenGlitch);

/* ═══════════════════════════════════════════════
   PROGRESSIVE UI DECAY
═══════════════════════════════════════════════ */
function applyDecay() {
  const ratio = chaosLevel / MAX_CHAOS;
  const root = document.documentElement;

  const r = Math.min(255, 10 + Math.floor(ratio * 40));
  const g = Math.max(0, Math.floor(2 - ratio * 2));
  const b = Math.max(0, Math.floor(2 - ratio * 2));
  root.style.setProperty("--bg-r", String(r));
  root.style.setProperty("--bg-g", String(g));
  root.style.setProperty("--bg-b", String(b));

  root.style.setProperty("--scanline-opacity", String(0.06 + ratio * 0.22));

  el.noiseOverlay.style.opacity = String(ratio * 0.14);

  const bars = "█".repeat(chaosLevel) + "░".repeat(MAX_CHAOS - chaosLevel);
  el.chaosCounter.textContent = `[CHAOS LEVEL: ${chaosLevel}/${MAX_CHAOS} ${bars}]`;
  el.chaosCounter.style.display = "block";

  document.body.className = chaosLevel >= 4 ? `chaos-${chaosLevel}` : "";

  // Also trigger a brief fullscreen glitch on each new query
  setTimeout(triggerFullscreenGlitch, 120);

  if (chaosLevel >= 2) startDriftLoop(ratio);
}

let driftTimer: ReturnType<typeof setInterval> | null = null;

function startDriftLoop(ratio: number) {
  if (driftTimer) clearInterval(driftTimer);
  driftTimer = setInterval(() => {
    const d = ratio * 5;
    const drift = (Math.random() * d * 2 - d).toFixed(1) + "px";
    const skew  = (Math.random() * ratio * 2 - ratio).toFixed(2) + "deg";
    document.documentElement.style.setProperty("--drift", drift);
    document.documentElement.style.setProperty("--font-skew", skew);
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

// Boot glitch
setTimeout(() => {
  triggerFullscreenGlitch();
  el.oracleTitle.style.textShadow = "4px 0 #ff004090, -4px 0 #00ffff70, 0 0 20px rgba(191,95,255,0.8)";
  setTimeout(() => { el.oracleTitle.style.textShadow = ""; }, 600);
}, 800);
