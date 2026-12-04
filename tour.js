// tour.js — opening page, definitions drawer and the optional guided tour.
// Relies on globals from app.js: state, setSelection, renderScatter, renderLine.

// ---------- opening page ----------
const intro = document.getElementById("intro");
function closeIntro(then) {
  if (intro.classList.contains("gone")) { if (then) then(); return; }
  intro.classList.add("fading");
  setTimeout(() => {
    intro.classList.add("gone");
    document.body.classList.remove("intro-open");
    if (then) then();
  }, 450);
}
document.body.classList.add("intro-open");
document.getElementById("enter-btn").addEventListener("click", () => closeIntro());
document.getElementById("tour-btn").addEventListener("click", () => closeIntro(() => Tour.start()));
// Scrolling down (wheel, touch swipe or arrow/page keys) fades the introduction out.
intro.addEventListener("wheel", (e) => { if (e.deltaY > 20) closeIntro(); }, { passive: true });
let touchY = null;
intro.addEventListener("touchstart", (e) => { touchY = e.touches[0].clientY; }, { passive: true });
intro.addEventListener("touchmove", (e) => { if (touchY !== null && touchY - e.touches[0].clientY > 40) closeIntro(); }, { passive: true });
document.addEventListener("keydown", (e) => {
  if (!intro.classList.contains("gone") && ["ArrowDown", "PageDown", " "].includes(e.key) && e.target === document.body) closeIntro();
});
document.getElementById("enter-btn").focus();

// ---------- Pip, the opening-page mascot ----------
(function pip() {
  const el = document.getElementById("pip");
  const say = document.getElementById("pip-say");
  if (!el) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const lines = ["Hi! Let's explore!", "Click Enter or take the tour!", "Women at work! 💼", "Mongolia is in gold ★", "So many charts! 💕"];
  let x = 40, dir = 1, pauseUntil = 0, last = performance.now(), stopped = false;
  const speak = (text, ms = 2200) => { say.textContent = text; say.classList.add("show"); setTimeout(() => say.classList.remove("show"), ms); };
  const anim = (cls, ms) => { el.classList.add(cls); setTimeout(() => el.classList.remove(cls), ms); };
  function hearts() {
    for (let i = 0; i < 6; i++) {
      const h = document.createElement("span");
      h.className = "pip-heart"; h.textContent = "♥";
      h.style.left = 26 + Math.random() * 20 + "px"; h.style.top = 10 + Math.random() * 20 + "px";
      h.style.setProperty("--dx", (Math.random() * 60 - 30) + "px");
      h.style.animationDelay = i * 0.08 + "s";
      el.appendChild(h); setTimeout(() => h.remove(), 1600);
    }
  }
  el.addEventListener("click", () => { hearts(); anim("hopping", 600); speak(lines[Math.floor(Math.random() * lines.length)]); pauseUntil = performance.now() + 1500; });
  setTimeout(() => { anim("waving", 2000); speak(lines[0]); }, 700);
  if (reduced) return;
  function step(now) {
    if (stopped || intro.classList.contains("gone")) return;
    const dt = Math.min(50, now - last); last = now;
    const max = el.parentElement.clientWidth - el.offsetWidth - 20;
    if (now < pauseUntil) { el.classList.remove("walking"); }
    else {
      el.classList.add("walking");
      x += dir * dt * 0.045;
      if (x > max || x < 20) {           // turn around at the card edges
        x = Math.max(20, Math.min(max, x)); dir *= -1; el.classList.toggle("flip", dir < 0);
        pauseUntil = now + 1400; anim("waving", 2000);
        if (Math.random() < 0.6) speak(lines[1 + Math.floor(Math.random() * (lines.length - 1))]);
      } else if (Math.random() < 0.0025) {  // now and then: stop for a hop
        pauseUntil = now + 900; anim("hopping", 600);
      }
    }
    el.style.left = x + "px";
    requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
})();

// ---------- definitions drawer ----------
const Drawer = {
  el: document.getElementById("defs-drawer"),
  tab: document.getElementById("defs-tab"),
  backdrop: document.getElementById("defs-backdrop"),
  open() {
    this.el.classList.add("open"); this.backdrop.hidden = false;
    this.el.setAttribute("aria-hidden", "false"); this.tab.setAttribute("aria-expanded", "true");
    document.getElementById("defs-close").focus({ preventScroll: true });
  },
  close() {
    this.el.classList.remove("open"); this.backdrop.hidden = true;
    this.el.setAttribute("aria-hidden", "true"); this.tab.setAttribute("aria-expanded", "false");
  },
  toggle() { this.el.classList.contains("open") ? this.close() : this.open(); },
};
Drawer.tab.addEventListener("click", () => Drawer.toggle());
document.getElementById("defs-close").addEventListener("click", () => Drawer.close());
Drawer.backdrop.addEventListener("click", () => Drawer.close());

// ---------- guided tour ----------
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
function setCheckbox(id, value) {
  const el = document.getElementById(id);
  if (el.checked !== value) { el.checked = value; el.dispatchEvent(new Event("change")); }
}
function setRadio(name, value) {
  const el = document.querySelector(`input[name=${name}][value=${value}]`);
  if (!el.checked) { el.checked = true; el.dispatchEvent(new Event("change")); }
}
function setMetric(value) {
  const el = document.getElementById("matrix-metric");
  if (el.value !== value) { el.value = value; el.dispatchEvent(new Event("change")); }
}

const STEPS = [
  {
    target: ".controls",
    title: "Your controls",
    text: "Everything on this page follows one <strong>country</strong> and one <strong>year</strong>. Pick a country from the menu here, or click any chart: a square in the matrix sets both the country and the year, and dragging across the line chart changes the year. <strong>Reset</strong> always brings you back to Mongolia in 2023.",
    before: async () => { setSelection({ country: "MNG", year: 2023 }, "tour"); setMetric("lfp_change_pp"); },
  },
  {
    target: "#matrix",
    title: "1 · The matrix: who changed, and when?",
    text: "Each <strong>row</strong> is a country and each <strong>column</strong> a year. Deep red squares mean women's participation fell compared with 1990; purple means it rose. <span class='mng-text'>★ Mongolia</span>, our focus country, is outlined in gold. Notice China's row turning deep red and Germany's turning purple, while Mongolia stays pale (almost no change).",
  },
  {
    target: "#card-matrix .card-head > label",
    title: "Change what the colors show",
    text: "Switch the matrix between the <strong>participation rate</strong>, the <strong>change since 1990</strong> and the <strong>gender gap</strong> (how many more men than women are in the labor force). The map below uses the same choice.",
  },
  {
    target: "#explain",
    title: "Click a square, get an explanation",
    text: "We just selected <strong>China in 2000</strong> for you. This panel on the right stays in place while you scroll (and scrolls on its own). It explains the numbers in plain words: the rank out of 10 countries, the gap between men and women, income and family size, and what was happening in that country at the time, with a source.",
    before: async () => { setSelection({ country: "CHN", year: 2000 }, "tour"); await wait(250); },
  },
  {
    target: "#card-scatter",
    title: "2 · The scatterplot: testing the relationship",
    text: "Each dot is a country in the selected year. <strong>Further right = richer</strong>, <strong>higher = more women in the labor force</strong>. Switch the x-axis to <strong>Fertility</strong> to compare family size instead. We turned on the <strong>trajectory</strong>: China's 1990–2023 path moves right (much richer) but <em>down</em> (fewer women working), so growth alone did not raise participation.",
    before: async () => { setSelection({ country: "CHN", year: 2023 }, "tour"); setRadio("scatter-x", "gdp_pc_ppp"); setCheckbox("trajectory", true); await wait(300); },
  },
  {
    target: "#card-line",
    title: "3 · The line chart: Mongolia vs. another country",
    text: "<span class='mng-text'>Gold is always Mongolia</span>; <strong style='color:#b3122e'>red</strong> is the country you selected; pale pink lines are the others for context. <strong>Drag across the chart</strong> to move the year for the whole page. Switch to <strong>Women vs. men</strong> to see the gender gap as a shaded band. The ▼ markers are sourced events in Mongolia.",
    before: async () => { setRadio("line-mode", "female"); await wait(200); },
  },
  {
    target: "#card-map",
    title: "4 · The map: where are these countries?",
    text: "The ten study countries have dark borders and use the same colors as the matrix. Click any of them to select it. Gray countries are not part of this study.",
  },
  {
    target: "#card-findings",
    title: "What the data show",
    text: "Our four main takeaways, in plain words. Use them as a starting point, then check them yourself in the charts.",
  },
  {
    target: "#defs-drawer",
    title: "Definitions, any time",
    text: "Not sure what <strong>pp</strong>, <strong>PPP</strong> or <strong>fertility rate</strong> means? Click the <strong>Definitions</strong> tab on the left edge of the screen at any time and this panel slides in.",
    before: async () => { window.scrollTo({ top: 0, behavior: "smooth" }); Drawer.open(); await wait(350); },
    after: () => Drawer.close(),
    place: "right",
  },
  {
    target: null,
    title: "You're ready to explore",
    text: "We've reset the page to <span class='mng-text'>Mongolia in 2023</span>. Try clicking China, Germany or India in the matrix and read the explanation on the right. You can restart this tour from the <strong>Guided tour</strong> button at the top.",
    before: async () => {
      setCheckbox("trajectory", false);
      setSelection({ country: "MNG", year: 2023 }, "reset");
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
  },
];

const Tour = {
  i: 0, active: false,
  layer: null, card: null, focused: null,
  build() {
    this.layer = document.createElement("div");
    this.layer.className = "tour-layer";
    this.card = document.createElement("div");
    this.card.className = "tour-card";
    this.card.setAttribute("role", "dialog");
    this.card.setAttribute("aria-live", "polite");
    document.body.append(this.layer, this.card);
    this.layer.addEventListener("click", () => this.end());
  },
  async start() {
    if (!this.layer) this.build();
    Drawer.close();
    this.active = true; this.i = 0;
    document.body.classList.add("touring");
    this.layer.hidden = false; this.card.hidden = false;
    await this.show();
  },
  async show() {
    const step = STEPS[this.i];
    this.unfocus();
    if (step.before) await step.before();
    const el = step.target ? document.querySelector(step.target) : null;
    if (el) {
      if (step.target !== "#defs-drawer") {
        // Tall targets go to the top of the screen (under the sticky bar) so the card fits below them.
        const tall = el.getBoundingClientRect().height > window.innerHeight * 0.4;
        el.scrollIntoView({ behavior: "smooth", block: tall ? "start" : "center" });
      }
      await wait(450);
      el.classList.add("tour-focus");
      this.focused = el;
      this.layer.classList.remove("full");
    } else {
      this.layer.classList.add("full");
    }
    const last = this.i === STEPS.length - 1;
    this.card.innerHTML = `
      <div class="tour-step">Step ${this.i + 1} of ${STEPS.length}</div>
      <h3>${step.title}</h3>
      <p>${step.text}</p>
      <div class="tour-nav">
        <button type="button" class="btn-ghost" data-act="skip">${last ? "Close" : "Skip tour"}</button>
        <span>
          ${this.i > 0 ? '<button type="button" class="btn-ghost" data-act="back">Back</button>' : ""}
          <button type="button" class="btn-primary small" data-act="next">${last ? "Start exploring" : "Next"}</button>
        </span>
      </div>`;
    this.card.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => this[b.dataset.act]()));
    this.position(el, step.place);
    this.card.querySelector('[data-act="next"]').focus({ preventScroll: true });
  },
  position(el, place) {
    const c = this.card, pad = 14, vw = window.innerWidth, vh = window.innerHeight;
    c.style.left = c.style.top = "";
    const cw = c.offsetWidth, ch = c.offsetHeight;
    if (!el) { c.style.left = (vw - cw) / 2 + "px"; c.style.top = (vh - ch) / 2 + "px"; return; }
    const r = el.getBoundingClientRect();
    let left, top;
    const roomRight = vw - r.right, roomLeft = r.left;
    if (place === "right" || (r.width < vw * 0.6 && roomRight > cw + pad * 2)) { left = r.right + pad; top = r.top + 20; }
    else if (r.width < vw * 0.6 && roomLeft > cw + pad * 2) { left = r.left - cw - pad; top = r.top + 20; }
    else if (vh - r.bottom > ch + pad) { top = r.bottom + pad; left = r.left; }
    else if (r.top > ch + pad) { top = r.top - ch - pad; left = r.left; }
    else { top = vh - ch - pad; left = r.right - cw; }   // no room: bottom-right corner
    left = Math.min(Math.max(pad, left), vw - cw - pad);
    top = Math.min(Math.max(pad, top), vh - ch - pad);
    c.style.left = left + "px"; c.style.top = top + "px";
  },
  unfocus() {
    if (this.focused) this.focused.classList.remove("tour-focus");
    this.focused = null;
  },
  async next() {
    const step = STEPS[this.i];
    if (step.after) step.after();
    if (this.i === STEPS.length - 1) return this.end();
    this.i++; await this.show();
  },
  async back() {
    const step = STEPS[this.i];
    if (step.after) step.after();
    if (this.i > 0) { this.i--; await this.show(); }
  },
  skip() { this.end(); },
  end() {
    const step = STEPS[this.i];
    if (step && step.after) step.after();
    this.active = false;
    this.unfocus();
    this.layer.hidden = true; this.card.hidden = true;
    document.body.classList.remove("touring");
  },
};
document.getElementById("tour-again").addEventListener("click", () => Tour.start());
window.addEventListener("resize", () => { if (Tour.active) Tour.position(Tour.focused, STEPS[Tour.i].place); });

// Keyboard: Esc closes the tour or the drawer; arrow keys move through the tour.
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") { if (Tour.active) Tour.end(); else Drawer.close(); }
  if (Tour.active && e.key === "ArrowRight") Tour.next();
  if (Tour.active && e.key === "ArrowLeft") Tour.back();
});

// Keep the sticky sidebar just below the top bar, whatever its height.
function syncBarHeight() {
  const h = document.getElementById("topbar").offsetHeight;
  document.documentElement.style.setProperty("--bar-h", h + "px");
}
window.addEventListener("resize", syncBarHeight);
syncBarHeight();
