import "./styles.css";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ------------------------------------------------------------------
   Anchors
   ------------------------------------------------------------------ */

document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener("click", (event) => {
    const id = link.getAttribute("href");
    if (!id || id === "#") return;
    const target = document.querySelector(id);
    if (!target) return;
    event.preventDefault();
    target.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth", block: "start" });
  });
});

/* ------------------------------------------------------------------
   Header + scroll progress
   ------------------------------------------------------------------ */

const header = document.getElementById("site-header");
const headerProgress = document.getElementById("header-progress-fill");

function updateChrome() {
  const y = window.scrollY;
  if (header) header.classList.toggle("is-scrolled", y > 24);

  const doc = document.documentElement;
  const max = doc.scrollHeight - window.innerHeight;
  const progress = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
  if (headerProgress) headerProgress.style.width = `${(progress * 100).toFixed(2)}%`;
}

window.addEventListener("scroll", updateChrome, { passive: true });
window.addEventListener("resize", updateChrome);
updateChrome();

/* ------------------------------------------------------------------
   Hero entrance
   ------------------------------------------------------------------ */

const heroLines = document.querySelectorAll(".hero-title .line > span");

function playHero() {
  if (prefersReduced) {
    gsap.set([heroLines, ".hero-sub", ".hero-actions", ".hero-meta", ".hero-live"], {
      opacity: 1,
      y: 0,
    });
    return;
  }

  gsap
    .timeline({ defaults: { ease: "power3.out" } })
    .from(heroLines, { yPercent: 118, duration: 1.15, stagger: 0.1 }, 0.12)
    .from(".hero-sub", { opacity: 0, y: 18, duration: 0.8 }, 0.5)
    .from(".hero-actions", { opacity: 0, y: 18, duration: 0.8 }, 0.62)
    .from(".hero-meta", { opacity: 0, duration: 0.7 }, 0.76)
    .from(".hero-live", { opacity: 0, y: -22, scale: 0.98, duration: 1.1, ease: "power3.out" }, 0.05)
    .from(".hero-screen-edge", { scaleX: 0.4, opacity: 0, duration: 1, ease: "power3.inOut" }, 0.05);
}

const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
Promise.race([fontsReady, new Promise((resolve) => setTimeout(resolve, 600))]).then(playHero);

/* ------------------------------------------------------------------
   Scroll reveals
   ------------------------------------------------------------------ */

if (!prefersReduced) {
  document.querySelectorAll(".reveal-lines").forEach((block) => {
    const lines = block.querySelectorAll(".line > span");
    if (!lines.length) return;
    gsap.from(lines, {
      yPercent: 112,
      duration: 1.05,
      stagger: 0.08,
      ease: "power4.out",
      scrollTrigger: { trigger: block, start: "top 88%", once: true },
    });
  });
}

/* ------------------------------------------------------------------
   Tour — one sticky stage, four states
   ------------------------------------------------------------------ */

const tour = document.getElementById("tour");
const tourIndex = [...document.querySelectorAll(".tour-index li")];
const tourRenders = [...document.querySelectorAll(".tour-render")];
const tourPanels = [...document.querySelectorAll(".tour-panel")];
const tourProgress = document.querySelector(".tour-progress span");
const tourStates = ["music", "agents", "screenshot", "shelf"];

let activeTour = -1;

function setTour(index) {
  if (!tour || index === activeTour) return;
  activeTour = index;
  const state = tourStates[index];
  tour.dataset.state = state;

  tourIndex.forEach((li, i) => li.classList.toggle("is-active", i === index));
  tourRenders.forEach((render) => render.classList.toggle("is-active", render.dataset.state === state));
  tourPanels.forEach((panel) => panel.classList.toggle("is-active", panel.dataset.panel === state));
}

function updateTour() {
  if (!tour) return;
  const rect = tour.getBoundingClientRect();
  const total = tour.offsetHeight - window.innerHeight;
  if (total <= 0) return;
  const progress = Math.min(1, Math.max(0, -rect.top / total));
  const index = Math.min(tourStates.length - 1, Math.floor(progress * tourStates.length));
  setTour(index);
  if (tourProgress) tourProgress.style.width = `${(progress * 100).toFixed(2)}%`;
}

window.addEventListener("scroll", updateTour, { passive: true });
window.addEventListener("resize", updateTour);
updateTour();

tourIndex.forEach((li) => {
  li.addEventListener("click", () => {
    const index = Number(li.dataset.index);
    if (!tour || Number.isNaN(index)) return;
    const top = tour.offsetTop + ((tour.offsetHeight - window.innerHeight) * (index + 0.02)) / tourStates.length;
    window.scrollTo({ top, behavior: "smooth" });
  });
});

/* ------------------------------------------------------------------
   Live product renders
   ------------------------------------------------------------------ */

const liveElapsed = document.getElementById("live-elapsed");
const liveProgress = document.getElementById("live-progress");
const liveKnob = document.getElementById("live-knob");
const musicFills = [...document.querySelectorAll("[data-music-fill]")];
const musicKnobs = [...document.querySelectorAll("[data-music-knob]")];
const musicElapsed = [...document.querySelectorAll("[data-music-elapsed]")];
const lyricBlocks = [...document.querySelectorAll("[data-lyrics], .live-lyrics")];

const TRACK_TOTAL = 282;
let trackTime = 34;

function two(n) {
  return String(n).padStart(2, "0");
}

function clock(seconds) {
  return `${Math.floor(seconds / 60)}:${two(Math.floor(seconds % 60))}`;
}

function paintTrack() {
  const pct = (trackTime / TRACK_TOTAL) * 100;
  if (liveProgress) liveProgress.style.width = `${pct}%`;
  if (liveKnob) liveKnob.style.left = `${pct}%`;
  if (liveElapsed) liveElapsed.textContent = clock(trackTime);
  const remaining = document.getElementById("live-remaining");
  if (remaining) remaining.textContent = `-${clock(Math.max(0, TRACK_TOTAL - trackTime))}`;
  const seek = document.getElementById("live-progress-track");
  if (seek) seek.setAttribute("aria-valuenow", String(Math.round(pct)));
  musicFills.forEach((el) => (el.style.width = `${pct}%`));
  musicKnobs.forEach((el) => (el.style.left = `${pct}%`));
  musicElapsed.forEach((el) => (el.textContent = clock(trackTime)));
}

let trackPlaying = true;

if (!prefersReduced) {
  let last = performance.now();
  const stepTrack = (now) => {
    const delta = Math.min(0.2, (now - last) / 1000);
    last = now;
    if (trackPlaying) trackTime += delta;
    if (trackTime >= TRACK_TOTAL) trackTime = 0;
    paintTrack();
    requestAnimationFrame(stepTrack);
  };
  requestAnimationFrame(stepTrack);
  paintTrack();

  if (lyricBlocks.length) {
    setInterval(() => {
      lyricBlocks.forEach((block) => {
        const spans = [...block.querySelectorAll("span")];
        if (spans.length < 2) return;
        const active = spans.findIndex((span) => span.classList.contains("is-active"));
        spans.forEach((span) => span.classList.remove("is-active"));
        spans[(active + 1) % spans.length].classList.add("is-active");
      });
    }, 3400);
  }
}

/* ------------------------------------------------------------------
   Interactive hero island
   ------------------------------------------------------------------ */

const island = document.getElementById("live-notch");
const islandPanels = [...document.querySelectorAll(".live-panel")];
const islandTabs = [...document.querySelectorAll(".live-mod[data-panel]")];
let islandPanel = "music";

function showIslandPanel(name) {
  islandPanel = name;
  islandPanels.forEach((panel) => panel.classList.toggle("is-active", panel.dataset.panel === name));
  islandTabs.forEach((tab) => {
    const active = tab.dataset.panel === name;
    tab.classList.toggle("is-active", active);
    tab.setAttribute("aria-selected", String(active));
  });
  island?.classList.remove("is-collapsed");
}

islandTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    const name = tab.dataset.panel;
    if (name === islandPanel) {
      island?.classList.toggle("is-collapsed");
      return;
    }
    showIslandPanel(name);
  });
});

const playButton = document.getElementById("live-play");
playButton?.addEventListener("click", () => {
  trackPlaying = !trackPlaying;
  playButton.classList.toggle("is-paused", !trackPlaying);
  playButton.setAttribute("aria-pressed", String(trackPlaying));
  playButton.setAttribute("aria-label", trackPlaying ? "Pause" : "Play");
});

const seekTrack = document.getElementById("live-progress-track");
const seekTo = (clientX) => {
  if (!seekTrack) return;
  const rect = seekTrack.getBoundingClientRect();
  const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
  trackTime = ratio * TRACK_TOTAL;
  paintTrack();
};

seekTrack?.addEventListener("pointerdown", (event) => {
  seekTo(event.clientX);
  seekTrack.setPointerCapture?.(event.pointerId);
});
seekTrack?.addEventListener("pointermove", (event) => {
  if (event.buttons === 1) seekTo(event.clientX);
});
seekTrack?.addEventListener("keydown", (event) => {
  if (event.key === "ArrowRight") {
    trackTime = Math.min(TRACK_TOTAL, trackTime + 5);
    paintTrack();
  } else if (event.key === "ArrowLeft") {
    trackTime = Math.max(0, trackTime - 5);
    paintTrack();
  }
});

const shotTimeEl = document.getElementById("live-shot-time");
let liveShotLeft = 299;
if (shotTimeEl) {
  setInterval(() => {
    liveShotLeft = liveShotLeft <= 0 ? 299 : liveShotLeft - 1;
    shotTimeEl.textContent = clock(liveShotLeft);
  }, 1000);
}

const shotKeep = document.getElementById("live-shot-keep");
const shotDelete = document.getElementById("live-shot-delete");
const shotPanel = document.querySelector('.live-panel[data-panel="screenshot"]');
const shotTitle = shotPanel?.querySelector(".live-shot-copy strong");
const shelfList = document.getElementById("live-shelf");

shotKeep?.addEventListener("click", () => {
  if (!shelfList) return;
  const rows = shelfList.querySelectorAll(".live-shelf-row").length;
  const row = document.createElement("div");
  row.className = "live-shelf-row";
  row.innerHTML = `<span class="live-shelf-thumb"></span><span class="live-shelf-name">Screenshot ${19 + rows}</span><span class="live-shelf-time">5:00</span>`;
  shelfList.appendChild(row);
  liveShotLeft = 299;
  showIslandPanel("shelf");
});

shotDelete?.addEventListener("click", () => {
  if (!shotTitle) return;
  shotTitle.textContent = "Deleted";
  shotPanel?.classList.add("is-done");
  window.setTimeout(() => {
    shotTitle.textContent = "Keep screenshot?";
    shotPanel?.classList.remove("is-done");
    liveShotLeft = 299;
    showIslandPanel("music");
  }, 950);
});

if (!prefersReduced) {
  const shotCount = document.querySelector("[data-shot-count]");
  const shotRing = document.querySelector("[data-shot-ring]");
  const shotTotal = 15;
  let shot = shotTotal;
  const paintShot = () => {
    if (shotCount) shotCount.textContent = String(shot);
    if (shotRing) {
      const circumference = 2 * Math.PI * 18;
      shotRing.style.strokeDashoffset = String(circumference * (1 - shot / shotTotal));
    }
  };
  paintShot();
  setInterval(() => {
    shot = shot <= 0 ? shotTotal : shot - 1;
    paintShot();
  }, 1000);

  const shelfCounts = [...document.querySelectorAll("[data-shelf-count]")];
  let shelfA = 18;
  let shelfB = 26;
  setInterval(() => {
    shelfA = shelfA <= 0 ? 20 : shelfA - 1;
    shelfB = shelfB <= 0 ? 28 : shelfB - 1;
    shelfCounts.forEach((el, i) => {
      const value = i === 0 ? shelfA : shelfB;
      el.textContent = `0:${two(value)}`;
    });
  }, 1000);

}

/* ------------------------------------------------------------------
   Scroll cues
   ------------------------------------------------------------------ */

if (!prefersReduced) {
  gsap.fromTo(
    ".tour-index",
    { opacity: 0.45, y: 20 },
    {
      opacity: 1,
      y: 0,
      ease: "none",
      scrollTrigger: { trigger: ".tour", start: "top 78%", end: "top 26%", scrub: true },
    },
  );
}

/* ------------------------------------------------------------------
   Screenshot demo
   ------------------------------------------------------------------ */

const demoCard = document.getElementById("demo-card");
const demoCountdown = document.getElementById("demo-countdown");
const demoProgressFill = document.getElementById("demo-progress-fill");
const demoResult = document.getElementById("demo-result");
const demoShelf = document.getElementById("demo-shelf");
const demoShelfRows = document.getElementById("demo-shelf-rows");
const demoKeep = document.getElementById("demo-keep");
const demoDelete = document.getElementById("demo-delete");
const demoReset = document.getElementById("demo-reset");

const TOTAL = 299;
let remaining = TOTAL;
let demoTimer = null;
let demoRunning = true;
const shelfItems = [];

function formatTime(seconds) {
  const m = Math.floor(Math.max(0, seconds) / 60);
  const s = Math.max(0, seconds) % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function renderShelf() {
  if (!demoShelf || !demoShelfRows) return;
  demoShelf.hidden = shelfItems.length === 0;
  demoShelfRows.innerHTML = shelfItems
    .map(
      (item) => `
        <div class="demo-shelf-row">
          <span class="demo-shelf-thumb" aria-hidden="true"></span>
          <div><strong>${item.label}</strong><span>${item.note}</span></div>
          <em>${item.status}</em>
        </div>`,
    )
    .join("");
}

function tickDemo() {
  remaining -= 1;
  if (demoCountdown) demoCountdown.textContent = formatTime(remaining);
  if (demoProgressFill) demoProgressFill.style.width = `${(remaining / TOTAL) * 100}%`;
  if (remaining <= 0) {
    stopDemo();
    shelfItems.unshift({ label: "Screenshot", note: "Folded back into the Shelf", status: "expired" });
    renderShelf();
    if (demoResult) demoResult.textContent = "Timer ended — the screenshot folded back into the Shelf.";
    if (demoCard) demoCard.classList.add("is-hidden");
  }
}

function stopDemo() {
  demoRunning = false;
  if (demoTimer) {
    clearInterval(demoTimer);
    demoTimer = null;
  }
}

function startDemo() {
  stopDemo();
  demoRunning = true;
  remaining = TOTAL;
  if (demoCountdown) demoCountdown.textContent = formatTime(remaining);
  if (demoProgressFill) demoProgressFill.style.width = "100%";
  if (demoResult) demoResult.textContent = "";
  if (demoCard) demoCard.classList.remove("is-hidden");
  demoTimer = setInterval(tickDemo, 1000);
}

if (demoCard) {
  startDemo();

  demoKeep?.addEventListener("click", () => {
    stopDemo();
    shelfItems.unshift({ label: "Screenshot kept", note: "Saved to the Shelf", status: "kept" });
    renderShelf();
    if (demoResult) demoResult.textContent = "Kept. The file stays, and the Shelf remembers it.";
    demoCard.classList.add("is-hidden");
  });

  demoDelete?.addEventListener("click", () => {
    stopDemo();
    if (demoResult) demoResult.textContent = "Deleted. Nothing was written to disk.";
    demoCard.classList.add("is-hidden");
  });

  demoReset?.addEventListener("click", () => {
    shelfItems.length = 0;
    renderShelf();
    startDemo();
  });
}

/* ------------------------------------------------------------------
   Notch lock
   ------------------------------------------------------------------ */

const lockSection = document.getElementById("lock");
const lockNotch = document.getElementById("lock-notch");
const lockToast = document.getElementById("lock-toast");
const lockToggle = document.getElementById("lock-toggle");
let locked = false;
let toastTimer = null;

function showToast(message) {
  if (!lockToast) return;
  lockToast.textContent = message;
  lockToast.classList.add("is-visible");
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => lockToast.classList.remove("is-visible"), 2600);
}

function setLocked(next) {
  locked = next;
  lockSection?.classList.toggle("is-locked", locked);
  lockNotch?.classList.toggle("is-locked", locked);
  if (lockToggle) lockToggle.textContent = locked ? "Unlock the notch" : "Lock the notch";
  showToast(locked ? "Notch locked · Ctrl + Alt + L" : "Notch unlocked");
}

lockToggle?.addEventListener("click", () => setLocked(!locked));

lockNotch?.addEventListener("click", () => {
  if (locked) {
    gsap.fromTo(
      lockNotch,
      { x: -7 },
      { x: 0, duration: 0.55, ease: "elastic.out(1, 0.28)" },
    );
    showToast("Blocked — the notch refuses to open");
  } else {
    showToast("Expanded (demo)");
  }
});

/* ------------------------------------------------------------------
   Package tabs + copy
   ------------------------------------------------------------------ */

const tabButtons = [...document.querySelectorAll(".package-tabs [data-tab]")];
const tabPanels = [...document.querySelectorAll(".package-code pre[data-panel]")];
const copyButton = document.getElementById("copy-command");

tabButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const tab = button.dataset.tab;
    tabButtons.forEach((b) => b.setAttribute("aria-selected", String(b === button)));
    tabPanels.forEach((panel) => {
      panel.hidden = panel.dataset.panel !== tab;
    });
    if (copyButton) copyButton.textContent = "Copy";
  });
});

copyButton?.addEventListener("click", async () => {
  const visible = tabPanels.find((panel) => !panel.hidden);
  if (!visible) return;
  const text = visible.querySelector("code")?.textContent ?? "";
  try {
    await navigator.clipboard.writeText(text);
    copyButton.textContent = "Copied";
    setTimeout(() => (copyButton.textContent = "Copy"), 1600);
  } catch {
    copyButton.textContent = "Select & copy";
  }
});

/* ------------------------------------------------------------------
   Resize housekeeping
   ------------------------------------------------------------------ */

window.addEventListener("load", () => {
  ScrollTrigger.refresh();
  updateTour();
  updateChrome();
});
