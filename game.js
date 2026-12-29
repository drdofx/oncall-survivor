const NODES = [
  { id: "gateway", name: "API GATEWAY", icon: "🌐" },
  { id: "auth", name: "AUTH SERVICE", icon: "🔐" },
  { id: "rail", name: "PAYMENT RAIL", icon: "💸" },
  { id: "redis", name: "REDIS CACHE", icon: "⚡" },
  { id: "ledger", name: "CORE LEDGER DB", icon: "🗄️" },
  { id: "kafka", name: "EVENT BROKER", icon: "📨" },
];

const ACTIONS = [
  { id: "RESTART", key: "R", label: "RESTART" },
  { id: "ROLLBACK", key: "B", label: "ROLLBACK" },
  { id: "FLUSH", key: "F", label: "FLUSH" },
  { id: "KILL_QUERY", key: "K", label: "KILL QUERY" },
  { id: "CIRCUIT_BREAK", key: "X", label: "CIRCUIT BREAK" },
  { id: "DECLINE", key: "D", label: "DECLINE" },
];

const INCIDENT_POOL = [
  { node: "ledger", sev: "P0", title: "UPDATE without WHERE locked 1.2M rows", action: "KILL_QUERY" },
  { node: "ledger", sev: "P1", title: "Connection pool exhausted (200/200)", action: "RESTART" },
  { node: "ledger", sev: "P1", title: "Someone ran SELECT * on audit_logs", action: "KILL_QUERY" },
  { node: "rail", sev: "P0", title: "Retry storm (x420) hammering partner rail", action: "CIRCUIT_BREAK" },
  { node: "rail", sev: "P1", title: "Hotfix merged directly to main at 17:02", action: "ROLLBACK" },
  { node: "rail", sev: "P0", title: "Timeout cascade blocking payout workers", action: "CIRCUIT_BREAK" },
  { node: "redis", sev: "P1", title: "OOM: intern cached base64 PDFs in Redis", action: "FLUSH" },
  { node: "redis", sev: "P2", title: "Stale balance TTL set to 365 days", action: "FLUSH" },
  { node: "gateway", sev: "P1", title: "Deploy v4.2.0-friday returns 502 on /pay", action: "ROLLBACK" },
  { node: "gateway", sev: "P2", title: 'PM pings: "quick 5-min alignment call?"', action: "DECLINE" },
  { node: "auth", sev: "P1", title: "JWT pod leaking goroutines (98% RAM)", action: "RESTART" },
  { node: "auth", sev: "P2", title: 'VP asks: "can we ship dark mode tonight?"', action: "DECLINE" },
  { node: "kafka", sev: "P1", title: "Consumer lag spiked to 890k events", action: "RESTART" },
  { node: "kafka", sev: "P0", title: "Duplicate poison pill flooding dead-letter", action: "CIRCUIT_BREAK" },
  { node: "gateway", sev: "P1", title: "Typo in CORS env broke checkout UI", action: "ROLLBACK" },
  { node: "redis", sev: "P2", title: "Cache stampede after promo blast", action: "FLUSH" },
];

const TITLES = [
  { min: 0, title: "Intern With SSH Access", cause: "Forgot production was not staging." },
  { min: 5, title: "Slack Status: 'Looking Into It'", cause: "Acknowledged the page, then made tea." },
  { min: 12, title: "L5 On-Call Firefighter", cause: "Outlasted three deploys before sanity ran out." },
  { min: 22, title: "Senior Incident Commander", cause: "Heroic run. Even the PM stopped pinging." },
  { min: 35, title: "Staff Reliability Wizard", cause: "Rumored to smell bad regex through Wi-Fi." },
  { min: 50, title: "Mythical 10x War-Room Legend", cause: "The servers only crashed out of respect." },
];

const BEST_KEY = "oncall_survivor_best_v1";

// Synthesized Web Audio sound effects (zero external assets).
class SynthAudio {
  constructor() {
    this.enabled = true;
    this.ctx = null;
  }

  ensure() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
    return this.ctx;
  }

  beep(freq, dur, type = "sine", gainVal = 0.08, slideTo = null) {
    const ctx = this.ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    gain.gain.setValueAtTime(gainVal, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  }

  spawn() { this.beep(520, 0.09, "triangle", 0.06, 660); }
  fix(combo) { this.beep(520 + Math.min(combo, 10) * 45, 0.14, "sine", 0.08, 880 + Math.min(combo, 10) * 40); }
  wrong() { this.beep(180, 0.16, "sawtooth", 0.09, 110); }
  breach() { this.beep(140, 0.35, "sawtooth", 0.12, 55); }
  coffee() { this.beep(440, 0.25, "triangle", 0.08, 1040); }
}

const audio = new SynthAudio();

const el = (id) => document.getElementById(id);
const appEl = el("app");
const nodesEl = el("nodes");
const queueEl = el("queue");
const emptyEl = el("empty-state");
const slackEl = el("slack-log");
const statusDot = el("status-dot");
const shiftClock = el("shift-clock");
const alertLevel = el("alert-level");
const queueCount = el("queue-count");
const coffeeBtn = el("btn-coffee");
const coffeeCountEl = el("coffee-count");
const coffeeBanner = el("coffee-banner");

const state = {
  running: false,
  incidents: [],
  nextId: 1,
  selectedIdx: 0,
  score: 0,
  best: Number(localStorage.getItem(BEST_KEY) || "0"),
  combo: 1,
  maxCombo: 1,
  fixed: 0,
  breaches: 0,
  sanity: 4,
  maxSanity: 4,
  elapsed: 0,
  spawnTimer: 0,
  coffees: 1,
  coffeesUsed: 0,
  slowUntil: 0,
  lastFrame: 0,
  raf: null,
  lastCause: "",
};

function renderNodes() {
  nodesEl.innerHTML = "";
  for (const node of NODES) {
    const div = document.createElement("div");
    div.className = "node";
    div.id = `node-${node.id}`;
    div.innerHTML = `
      <div class="icon">${node.icon}</div>
      <div class="name">${node.name}</div>
      <div class="state">HEALTHY</div>
    `;
    nodesEl.appendChild(div);
  }
}

function logSlack(text, tone = "") {
  const li = document.createElement("li");
  const stamp = formatShiftClock(state.elapsed);
  li.className = tone;
  li.textContent = `[${stamp}] ${text}`;
  slackEl.prepend(li);
  while (slackEl.children.length > 20) slackEl.lastChild.remove();
}

function formatShiftClock(seconds) {
  const totalMin = 16 * 60 + 59 + Math.floor(seconds * 2.5);
  const day = totalMin >= 24 * 60 ? "SAT" : "FRI";
  const mins = totalMin % (24 * 60);
  const h = String(Math.floor(mins / 60)).padStart(2, "0");
  const m = String(mins % 60).padStart(2, "0");
  return `${day} ${h}:${m}`;
}

function triggerShake() {
  appEl.classList.remove("shake");
  void appEl.offsetWidth;
  appEl.classList.add("shake");
}

function flashNode(nodeId) {
  const node = el(`node-${nodeId}`);
  if (!node) return;
  node.classList.add("fixed-flash");
  setTimeout(() => node.classList.remove("fixed-flash"), 380);
}

function updateHUD() {
  el("hud-score").textContent = state.score.toLocaleString("en-US");
  el("hud-best").textContent = state.best.toLocaleString("en-US");
  el("hud-combo").textContent = `x${state.combo}`;
  el("hud-fixed").textContent = state.fixed;
  const uptime = Math.max(0, 100 - state.breaches * 4.2 - state.incidents.length * 0.4).toFixed(1);
  el("hud-uptime").textContent = `${uptime}%`;
  el("hud-sanity").textContent = "❤️".repeat(state.sanity) + "🖤".repeat(state.maxSanity - state.sanity);
  coffeeCountEl.textContent = state.coffees;
  coffeeBtn.disabled = !state.running || state.coffees <= 0;
  queueCount.textContent = `${state.incidents.length} OPEN`;

  const clock = formatShiftClock(state.elapsed);
  shiftClock.textContent = state.running ? `${clock} · LIVE INCIDENT SHIFT` : `${clock} · SHIFT IDLE`;

  const count = state.incidents.length;
  statusDot.className = "pulse-dot" + (count >= 4 ? " crit" : count >= 2 ? " warn" : "");
  alertLevel.className = "badge" + (count >= 4 ? " crit" : count >= 2 ? " warn" : "");
  alertLevel.textContent = count >= 4 ? "SEV-0 WAR ROOM" : count >= 2 ? "DEGRADED PERFORMANCE" : "ALL SYSTEMS NOMINAL";

  for (const node of NODES) {
    const nodeEl = el(`node-${node.id}`);
    if (!nodeEl) continue;
    const hit = state.incidents.some((inc) => inc.node === node.id);
    nodeEl.classList.toggle("firing", hit);
    nodeEl.querySelector(".state").textContent = hit ? "ALERTING" : "HEALTHY";
  }
}

function pickChoices(correctId) {
  const wrong = ACTIONS.filter((a) => a.id !== correctId)
    .sort(() => Math.random() - 0.5)
    .slice(0, 2);
  const correct = ACTIONS.find((a) => a.id === correctId);
  return [correct, ...wrong].sort(() => Math.random() - 0.5);
}

function spawnIncident() {
  if (state.incidents.length >= 6) return;
  const tpl = INCIDENT_POOL[Math.floor(Math.random() * INCIDENT_POOL.length)];
  const difficulty = Math.min(state.elapsed / 90, 1);
  const ttl = Math.max(5.2, 10.5 - difficulty * 4.2);
  const inc = {
    id: state.nextId++,
    ...tpl,
    ttl,
    remaining: ttl,
    choices: pickChoices(tpl.action),
  };
  state.incidents.push(inc);
  audio.spawn();
  logSlack(`${inc.sev} @${inc.node}: ${inc.title}`, inc.sev === "P0" ? "bad" : "warn");
  renderQueue();
}

function renderQueue() {
  emptyEl.classList.toggle("hidden", state.incidents.length > 0);
  const existing = new Set(state.incidents.map((i) => `inc-${i.id}`));
  for (const child of [...queueEl.querySelectorAll(".card")]) {
    if (!existing.has(child.id)) child.remove();
  }
  state.selectedIdx = Math.min(state.selectedIdx, Math.max(0, state.incidents.length - 1));

  state.incidents.forEach((inc, idx) => {
    let card = el(`inc-${inc.id}`);
    if (!card) {
      card = document.createElement("article");
      card.id = `inc-${inc.id}`;
      card.className = "card";
      card.innerHTML = `
        <div class="card-top">
          <div>
            <div class="card-meta"><span class="sev">${inc.sev}</span>#${idx + 1} · ${inc.node.toUpperCase()}</div>
            <h3 class="card-title">${inc.title}</h3>
          </div>
          <span class="card-time">${inc.remaining.toFixed(1)}s</span>
        </div>
        <div class="bar"><div class="bar-fill"></div></div>
        <div class="actions"></div>
      `;
      card.addEventListener("click", () => {
        state.selectedIdx = state.incidents.findIndex((x) => x.id === inc.id);
        renderQueue();
      });
      const actionsWrap = card.querySelector(".actions");
      for (const act of inc.choices) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "action-btn";
        btn.innerHTML = `<kbd>${act.key}</kbd>${act.label}`;
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          resolveIncident(inc.id, act.id);
        });
        actionsWrap.appendChild(btn);
      }
      queueEl.appendChild(card);
    }

    const ratio = Math.max(0, inc.remaining / inc.ttl);
    card.classList.toggle("urgent", ratio < 0.35);
    card.classList.toggle("selected", idx === state.selectedIdx);
    card.querySelector(".card-meta").innerHTML = `<span class="sev">${inc.sev}</span>#${idx + 1} · ${inc.node.toUpperCase()}`;
    card.querySelector(".card-time").textContent = `${Math.max(0, inc.remaining).toFixed(1)}s`;
    card.querySelector(".bar-fill").style.width = `${ratio * 100}%`;
  });
}

function resolveIncident(incId, actionId) {
  if (!state.running) return;
  const idx = state.incidents.findIndex((i) => i.id === incId);
  if (idx === -1) return;
  const inc = state.incidents[idx];

  if (inc.action === actionId) {
    state.incidents.splice(idx, 1);
    const pts = Math.round((100 + inc.remaining * 18) * state.combo);
    state.score += pts;
    state.fixed++;
    state.combo = Math.min(12, state.combo + 1);
    state.maxCombo = Math.max(state.maxCombo, state.combo);
    if (state.fixed % 10 === 0 && state.coffees < 3) {
      state.coffees++;
      logSlack("☕ Bonus espresso delivered to your desk!", "good");
    }
    audio.fix(state.combo);
    flashNode(inc.node);
    logSlack(`✓ Fixed ${inc.node} with ${actionId.replace("_", " ")} (+${pts})`, "good");
    if (state.score > state.best) {
      state.best = state.score;
      localStorage.setItem(BEST_KEY, String(state.best));
    }
    renderQueue();
    updateHUD();
  } else {
    state.combo = 1;
    state.sanity--;
    state.lastCause = `Wrong runbook (${actionId.replace("_", " ")}) on "${inc.title}".`;
    audio.wrong();
    triggerShake();
    logSlack(`✗ Wrong action on ${inc.node}! Sanity -1`, "bad");
    updateHUD();
    if (state.sanity <= 0) gameOver();
  }
}

function drinkCoffee() {
  if (!state.running || state.coffees <= 0) return;
  state.coffees--;
  state.coffeesUsed++;
  state.slowUntil = performance.now() + 4000;
  audio.coffee();
  coffeeBanner.classList.remove("hidden");
  appEl.classList.add("coffee-active");
  logSlack("☕ Espresso kicked in — SLA timers slowed 50% for 4s!", "good");
  updateHUD();
}

function gameOver() {
  state.running = false;
  if (state.raf) cancelAnimationFrame(state.raf);
  coffeeBanner.classList.add("hidden");
  appEl.classList.remove("coffee-active");

  let rank = TITLES[0];
  for (const t of TITLES) {
    if (state.fixed >= t.min) rank = t;
  }

  el("pm-title").textContent = rank.title;
  el("pm-cause").textContent = `Root cause: ${state.lastCause || rank.cause}`;
  el("pm-score").textContent = state.score.toLocaleString("en-US");
  el("pm-best").textContent = state.best.toLocaleString("en-US");
  el("pm-time").textContent = `${state.elapsed.toFixed(1)}s`;
  el("pm-fixed").textContent = state.fixed;
  el("pm-combo").textContent = `x${state.maxCombo}`;
  el("pm-coffee").textContent = state.coffeesUsed;

  const summary = [
    `🚨 Post-Mortem: ${rank.title}`,
    `• Score: ${state.score.toLocaleString("en-US")} (Best: ${state.best.toLocaleString("en-US")})`,
    `• Survived: ${state.elapsed.toFixed(1)}s | Mitigated: ${state.fixed} | Max Combo: x${state.maxCombo}`,
    `• Root cause: ${state.lastCause || rank.cause}`,
    `• Action item: do not deploy on Friday.`,
  ].join("\n");
  el("pm-summary").textContent = summary;

  el("overlay-gameover").classList.remove("hidden");
  updateHUD();
}

function tick(now) {
  if (!state.running) return;
  const rawDt = Math.min(0.1, (now - state.lastFrame) / 1000);
  state.lastFrame = now;
  const slowed = now < state.slowUntil;
  const dt = slowed ? rawDt * 0.5 : rawDt;

  if (!slowed && !coffeeBanner.classList.contains("hidden")) {
    coffeeBanner.classList.add("hidden");
    appEl.classList.remove("coffee-active");
  }

  state.elapsed += rawDt;
  state.spawnTimer -= dt;
  const spawnInterval = Math.max(1.05, 3.2 - state.elapsed * 0.025);
  if (state.spawnTimer <= 0) {
    spawnIncident();
    state.spawnTimer = spawnInterval;
  }

  for (let i = state.incidents.length - 1; i >= 0; i--) {
    const inc = state.incidents[i];
    inc.remaining -= dt;
    if (inc.remaining <= 0) {
      state.incidents.splice(i, 1);
      state.breaches++;
      state.combo = 1;
      state.sanity--;
      state.lastCause = `SLA breached on ${inc.node.toUpperCase()}: "${inc.title}".`;
      audio.breach();
      triggerShake();
      logSlack(`💥 SLA BREACH on ${inc.node}! Sanity -1`, "bad");
      if (state.sanity <= 0) {
        renderQueue();
        gameOver();
        return;
      }
    }
  }

  renderQueue();
  updateHUD();
  state.raf = requestAnimationFrame(tick);
}

function startGame() {
  Object.assign(state, {
    running: true,
    incidents: [],
    nextId: 1,
    selectedIdx: 0,
    score: 0,
    combo: 1,
    maxCombo: 1,
    fixed: 0,
    breaches: 0,
    sanity: 4,
    elapsed: 0,
    spawnTimer: 0.4,
    coffees: 1,
    coffeesUsed: 0,
    slowUntil: 0,
    lastCause: "",
  });
  slackEl.innerHTML = "";
  logSlack("Shift started. Nobody touch prod.", "warn");
  el("overlay-start").classList.add("hidden");
  el("overlay-gameover").classList.add("hidden");
  coffeeBanner.classList.add("hidden");
  appEl.classList.remove("coffee-active");
  renderQueue();
  updateHUD();
  state.lastFrame = performance.now();
  state.raf = requestAnimationFrame(tick);
}

// Event bindings
el("btn-start").addEventListener("click", startGame);
el("btn-retry").addEventListener("click", startGame);
coffeeBtn.addEventListener("click", drinkCoffee);
el("btn-sound").addEventListener("click", () => {
  audio.enabled = !audio.enabled;
  el("btn-sound").textContent = audio.enabled ? "🔊" : "🔇";
});
el("btn-copy").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(el("pm-summary").textContent);
    el("btn-copy").textContent = "COPIED!";
    setTimeout(() => (el("btn-copy").textContent = "COPY SLACK SUMMARY"), 1500);
  } catch {
    el("btn-copy").textContent = "SELECT & COPY MANUALLY";
  }
});

window.addEventListener("keydown", (e) => {
  if (!state.running) return;
  const key = e.key.toUpperCase();
  if (key >= "1" && key <= "6") {
    const idx = Number(key) - 1;
    if (idx < state.incidents.length) {
      state.selectedIdx = idx;
      renderQueue();
    }
    return;
  }
  if (key === "C") {
    drinkCoffee();
    return;
  }
  const matched = ACTIONS.find((a) => a.key === key);
  if (matched && state.incidents[state.selectedIdx]) {
    resolveIncident(state.incidents[state.selectedIdx].id, matched.id);
  }
});

renderNodes();
updateHUD();
