const API_BASE = "/api";

let chaosLevel = 0;
const MAX_CHAOS = 5;
const history: Array<{ q: string; a: string }> = [];

const el = {
  input: document.getElementById("questionInput") as HTMLTextAreaElement,
  btn: document.getElementById("consultBtn") as HTMLButtonElement,
  loading: document.getElementById("loadingMsg") as HTMLElement,
  error: document.getElementById("errorMsg") as HTMLElement,
  prophecySection: document.getElementById("prophecySection") as HTMLElement,
  prophecyText: document.getElementById("prophecyText") as HTMLElement,
  historySection: document.getElementById("historySection") as HTMLElement,
  historyList: document.getElementById("historyList") as HTMLElement,
  chaosCounter: document.getElementById("chaosCounter") as HTMLElement,
  noiseOverlay: document.getElementById("noiseOverlay") as HTMLElement,
  oracleTitle: document.getElementById("oracleTitle") as HTMLElement,
};

// Apply progressive UI decay based on chaos level
function applyDecay() {
  const ratio = chaosLevel / MAX_CHAOS;
  const root = document.documentElement;

  // Background shifts darker/redder
  const r = Math.min(255, 10 + Math.floor(ratio * 40));
  const g = Math.max(0, Math.floor(2 - ratio * 2));
  const b = Math.max(0, Math.floor(2 - ratio * 2));
  root.style.setProperty("--bg-r", String(r));
  root.style.setProperty("--bg-g", String(g));
  root.style.setProperty("--bg-b", String(b));

  // Scanlines intensify
  root.style.setProperty("--scanline-opacity", String(0.06 + ratio * 0.22));

  // Noise overlay appears
  el.noiseOverlay.style.opacity = String(ratio * 0.14);

  // Chaos counter
  const bars = "█".repeat(chaosLevel) + "░".repeat(MAX_CHAOS - chaosLevel);
  el.chaosCounter.textContent = `[CHAOS LEVEL: ${chaosLevel}/${MAX_CHAOS} ${bars}]`;
  el.chaosCounter.style.display = "block";

  // Body class for CSS filter chaos
  document.body.className = chaosLevel >= 4 ? `chaos-${chaosLevel}` : "";

  // Drift layout and skew fonts at higher chaos
  if (chaosLevel >= 2) {
    startDriftLoop(ratio);
  }
}

let driftTimer: ReturnType<typeof setInterval> | null = null;

function startDriftLoop(ratio: number) {
  if (driftTimer) clearInterval(driftTimer);
  driftTimer = setInterval(() => {
    const d = ratio * 5;
    const drift = (Math.random() * d * 2 - d).toFixed(1) + "px";
    const skew = (Math.random() * ratio * 2 - ratio).toFixed(2) + "deg";
    document.documentElement.style.setProperty("--drift", drift);
    document.documentElement.style.setProperty("--font-skew", skew);
  }, 600 + Math.random() * 500);
}

// Type out prophecy character-by-character with glitch animation
function displayProphecy(text: string) {
  const el_p = el.prophecyText;
  el_p.textContent = "";
  el_p.setAttribute("data-text", "");
  el_p.classList.add("glitching");

  let i = 0;
  const typeNext = () => {
    if (i < text.length) {
      const visible = text.slice(0, i + 1);
      el_p.textContent = visible;
      el_p.setAttribute("data-text", visible);
      i++;
      setTimeout(typeNext, 22 + Math.random() * 28);
    } else {
      // Keep glitch for 2.5s then calm (unless high chaos)
      setTimeout(() => {
        el_p.classList.remove("glitching");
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

    if (!res.ok) {
      throw new Error(`[ERR ${res.status}] THE ORACLE REJECTS YOUR QUERY`);
    }

    const data = (await res.json()) as { prophecy?: string; error?: string };
    const prophecy = data.prophecy ?? "[DATA_CORRUPT: No transmission received]";

    // Increment chaos
    chaosLevel = Math.min(chaosLevel + 1, MAX_CHAOS);

    // Store history
    history.push({ q: question, a: prophecy });

    // Clear input
    el.input.value = "";

    // Apply UI decay
    applyDecay();

    // Show prophecy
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

// Event listeners
el.btn.addEventListener("click", consultOracle);
el.input.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) consultOracle();
});

// Boot glitch on title
setTimeout(() => {
  el.oracleTitle.style.textShadow = "3px 0 #ff004080, -3px 0 #00ffff60";
  setTimeout(() => { el.oracleTitle.style.textShadow = ""; }, 500);
}, 900);
