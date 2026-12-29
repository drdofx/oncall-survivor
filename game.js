const NODES = [
  { id: "gateway", name: "API GATEWAY", icon: "🌐", neighbors: ["auth", "redis"] },
  { id: "auth", name: "AUTH SERVICE", icon: "🔐", neighbors: ["gateway", "rail", "ledger"] },
  { id: "rail", name: "PAYMENT RAIL", icon: "💸", neighbors: ["auth", "kafka"] },
  { id: "redis", name: "REDIS CACHE", icon: "⚡", neighbors: ["gateway", "ledger"] },
  { id: "ledger", name: "CORE LEDGER DB", icon: "🗄️", neighbors: ["auth", "redis", "kafka"] },
  { id: "kafka", name: "EVENT BROKER", icon: "📨", neighbors: ["rail", "ledger"] },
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

const ACTS = [
  {
    at: 0,
    pill: "ACT I",
    text: "16:59 WIB. Bags packed. Headphones off. What could possibly go wrong?",
    slack: "@you: heading out early today guys 🙌",
  },
  {
    at: 18,
    pill: "ACT II",
    text: "An unreviewed hotfix just landed on main. Dashboards turned amber.",
    slack: '@intern-kevin: "just fixed a tiny typo directly in prod, should be fine"',
  },
  {
    at: 42,
    pill: "ACT III",
    text: "Marketing launched a 90% flash sale without warning infra. Brace for impact.",
    slack: '@marketing-bot: "🎉 MEGA PROMO LIVE! Expect 10x traffic!"',
  },
  {
    at: 72,
    pill: "ACT IV",
    text: "The CTO joined the Slack huddle. Every second counts. Godspeed, SRE.",
    slack: '@cto-budi: "quick question, why is checkout returning 502?"',
  },
];

const SLACK_DRAMA = [
  '@pm-rina: "is this related to the button color change?"',
  '@intern-kevin: "wait what does --force do?"',
  '@status-page: "Users may experience minor existential dread."',
  '@dba-andi: "who ran DELETE without BEGIN?"',
  '@cto-budi: "looping in the whole engineering org to watch."',
  '@security-bot: "Alert: someone pasted .env into #random."',
  '@finance: "please reconcile before midnight 🙏"',
  '@monitoring: "Grafana is down too. Use vibes."',
];

const BOSSES = [
  {
    name: "THE 99% FLASH SALE TSUNAMI",
    desc: "Marketing fired 50,000 TPS at /checkout without warning infra.",
    steps: ["CIRCUIT_BREAK", "FLUSH", "RESTART"],
    ttl: 18,
  },
  {
    name: "THE FRIDAY DROP INDEX MIGRATION",
    desc: "Someone ran blocking DDL on ledger_entries during peak settlement.",
    steps: ["KILL_QUERY", "ROLLBACK", "RESTART"],
    ttl: 18,
  },
  {
    name: "THE EXPIRED TLS CERT CASCADE",
    desc: "The wildcard cert expired at 18:01. Every microservice is panicking.",
    steps: ["ROLLBACK", "CIRCUIT_BREAK", "RESTART"],
    ttl: 17,
  },
];

const TITLES = [
  { min: 0, title: "Intern With SSH Access", cause: "Forgot production was not staging." },
  { min: 5, title: "Slack Status: 'Looking Into It'", cause: "Acknowledged the page, then made tea." },
  { min: 12, title: "L5 On-Call Firefighter", cause: "Outlasted three deploys before sanity ran out." },
  { min: 22, title: "Senior Incident Commander", cause: "Heroic run. Even the PM stopped pinging." },
  { min: 35, title: "Staff Reliability Wizard", cause: "Rumored to smell bad regex through Wi-Fi." },
  { min: 50, title: "Mythical 10x War-Room Legend", cause: "The servers only crashed out of respect." },
];

const MODES = {
  chill: {
    label: "CHILL 0.8x",
    sanity: 5,
    scoreMult: 0.8,
    ttlBase: 14.5,
    ttlMin: 9.0,
    spawnBase: 4.5,
    spawnMin: 2.1,
    maxOpen: 3,
    cascadeChance: 0.1,
    bestKey: "oncall_survivor_best_chill_v1",
  },
  standard: {
    label: "STANDARD",
    sanity: 4,
    scoreMult: 1,
    ttlBase: 13.0,
    ttlMin: 7.0,
    spawnBase: 3.8,
    spawnMin: 1.45,
    maxOpen: 4,
    cascadeChance: 0.18,
    bestKey: "oncall_survivor_best_v1",
  },
  hardcore: {
    label: "HARDCORE 1.5x",
    sanity: 3,
    scoreMult: 1.5,
    ttlBase: 8.5,
    ttlMin: 4.5,
    spawnBase: 2.4,
    spawnMin: 0.85,
    maxOpen: 6,
    cascadeChance: 0.45,
    bestKey: "oncall_survivor_best_hardcore_v1",
  },
};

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

  beep(freq, dur, type = "sine", gainVal = 0.08, slideTo = null, delay = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(gainVal, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur);
  }

  spawn() { this.beep(520, 0.09, "triangle", 0.06, 660); }
  fix(combo) { this.beep(520 + Math.min(combo, 10) * 45, 0.14, "sine", 0.08, 880 + Math.min(combo, 10) * 40); }
  wrong() { this.beep(180, 0.16, "sawtooth", 0.09, 110); }
  breach() { this.beep(140, 0.35, "sawtooth", 0.12, 55); }
  coffee() { this.beep(440, 0.25, "triangle", 0.08, 1040); }
  bossSpawn() {
    this.beep(220, 0.18, "sawtooth", 0.11, 180, 0);
    this.beep(180, 0.22, "sawtooth", 0.11, 140, 0.2);
    this.beep(140, 0.32, "sawtooth", 0.12, 90, 0.42);
  }
  bossWin() {
    this.beep(523, 0.14, "triangle", 0.09, null, 0);
    this.beep(659, 0.14, "triangle", 0.09, null, 0.12);
    this.beep(784, 0.16, "triangle", 0.09, null, 0.24);
    this.beep(1046, 0.35, "sine", 0.1, null, 0.38);
  }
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
const actPillEl = el("act-pill");
const storyTextEl = el("story-text");
const modeTagEl = el("mode-tag");
const bossBannerEl = el("boss-banner");
const bossNameEl = el("boss-name");
const bossDescEl = el("boss-desc");
const bossTimerEl = el("boss-timer");
const bossHpFillEl = el("boss-hp-fill");
const bossStepsEl = el("boss-steps");
const bossActionsEl = el("boss-actions");
const toastEl = el("toast");

let toastTimer = null;

const state = {
  mode: "standard",
  running: false,
  incidents: [],
  nextId: 1,
  selectedIdx: 0,
  score: 0,
  best: Number(localStorage.getItem(MODES.standard.bestKey) || "0"),
  combo: 1,
  maxCombo: 1,
  fixed: 0,
  bossesSlain: 0,
  nextBossAt: 10,
  boss: null,
  breaches: 0,
  sanity: 4,
  maxSanity: 4,
  elapsed: 0,
  actIdx: 0,
  dramaTimer: 11,
  spawnTimer: 0,
  coffees: 1,
  coffeesUsed: 0,
  slowUntil: 0,
  lastFrame: 0,
  raf: null,
  lastCause: "",
};

function cfg() {
  return MODES[state.mode];
}

function showToast(msg, tone = "") {
  toastEl.textContent = msg;
  toastEl.className = "toast" + (tone ? ` ${tone}` : "");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add("hidden"), 2300);
}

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
  while (slackEl.children.length > 24) slackEl.lastChild.remove();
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

function flashAllNodes() {
  for (const node of NODES) flashNode(node.id);
}

function flashNode(nodeId) {
  const node = el(`node-${nodeId}`);
  if (!node) return;
  node.classList.add("fixed-flash");
  setTimeout(() => node.classList.remove("fixed-flash"), 420);
}

function saveBest() {
  if (state.score > state.best) {
    state.best = state.score;
    localStorage.setItem(cfg().bestKey, String(state.best));
  }
}

function updateHUD() {
  el("hud-score").textContent = state.score.toLocaleString("en-US");
  el("hud-best").textContent = state.best.toLocaleString("en-US");
  el("hud-combo").textContent = `x${state.combo}`;
  el("hud-fixed").textContent = state.fixed;
  el("hud-bosses").textContent = state.bossesSlain;
  const uptime = Math.max(0, 100 - state.breaches * 4.2 - state.incidents.length * 0.4).toFixed(1);
  el("hud-uptime").textContent = `${uptime}%`;
  el("hud-sanity").textContent = "❤️".repeat(state.sanity) + "🖤".repeat(Math.max(0, state.maxSanity - state.sanity));
  coffeeCountEl.textContent = state.coffees;
  coffeeBtn.disabled = !state.running || state.coffees <= 0;
  queueCount.textContent = `${state.incidents.length} OPEN`;
  modeTagEl.textContent = cfg().label;

  const clock = formatShiftClock(state.elapsed);
  shiftClock.textContent = state.running ? `${clock} · LIVE INCIDENT SHIFT` : `${clock} · SHIFT IDLE`;

  const count = state.incidents.length + (state.boss ? 2 : 0);
  statusDot.className = "pulse-dot" + (count >= 4 ? " crit" : count >= 2 ? " warn" : "");
  alertLevel.className = "badge" + (count >= 4 ? " crit" : count >= 2 ? " warn" : "");
  alertLevel.textContent = state.boss
    ? "MAJOR INCIDENT ACTIVE"
    : count >= 4
      ? "SEV-0 WAR ROOM"
      : count >= 2
        ? "DEGRADED PERFORMANCE"
        : "ALL SYSTEMS NOMINAL";

  for (const node of NODES) {
    const nodeEl = el(`node-${node.id}`);
    if (!nodeEl) continue;
    const hit = Boolean(state.boss) || state.incidents.some((inc) => inc.node === node.id);
    nodeEl.classList.toggle("firing", hit);
    nodeEl.querySelector(".state").textContent = hit ? "ALERTING" : "HEALTHY";
  }
}

function checkActProgression() {
  let nextIdx = 0;
  for (let i = 0; i < ACTS.length; i++) {
    if (state.elapsed >= ACTS[i].at) nextIdx = i;
  }
  if (nextIdx !== state.actIdx) {
    state.actIdx = nextIdx;
    const act = ACTS[nextIdx];
    actPillEl.textContent = act.pill;
    storyTextEl.textContent = act.text;
    logSlack(`📢 ${act.pill}: ${act.text}`, "lore");
    logSlack(act.slack, "lore");
    showToast(`${act.pill} — ${act.text.split(".")[0]}!`);
  }
}

function spawnBoss() {
  const tpl = BOSSES[state.bossesSlain % BOSSES.length];
  state.boss = {
    ...tpl,
    stepIdx: 0,
    remaining: tpl.ttl,
  };
  appEl.classList.add("boss-mode");
  bossBannerEl.classList.remove("hidden");
  bossNameEl.textContent = tpl.name;
  bossDescEl.textContent = tpl.desc;
  audio.bossSpawn();
  triggerShake();
  logSlack(`🚨🚨 BOSS EVENT: ${tpl.name}! Execute ${tpl.steps.length}-step runbook!`, "bad");
  showToast(`BOSS: ${tpl.name}`, "bad");
  renderBoss();
}

function renderBoss() {
  if (!state.boss) {
    bossBannerEl.classList.add("hidden");
    appEl.classList.remove("boss-mode");
    return;
  }
  const b = state.boss;
  bossTimerEl.textContent = `${Math.max(0, b.remaining).toFixed(1)}s`;
  bossHpFillEl.style.width = `${Math.max(0, (b.remaining / b.ttl) * 100)}%`;

  bossStepsEl.innerHTML = "";
  b.steps.forEach((stepId, idx) => {
    const chip = document.createElement("span");
    const act = ACTIONS.find((a) => a.id === stepId);
    chip.className = "step-chip" + (idx < b.stepIdx ? " done" : idx === b.stepIdx ? " active" : "");
    chip.textContent = idx < b.stepIdx ? `✓ ${act.label}` : `${idx + 1}. ${act.label} [${act.key}]`;
    bossStepsEl.appendChild(chip);
  });

  bossActionsEl.innerHTML = "";
  for (const act of ACTIONS) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "action-btn";
    btn.innerHTML = `<kbd>${act.key}</kbd>${act.label}`;
    btn.addEventListener("click", () => handleBossAction(act.id));
    bossActionsEl.appendChild(btn);
  }
}

function handleBossAction(actionId) {
  if (!state.running || !state.boss) return;
  const b = state.boss;
  const expected = b.steps[b.stepIdx];
  if (actionId === expected) {
    b.stepIdx++;
    audio.fix(state.combo + b.stepIdx);
    if (b.stepIdx >= b.steps.length) {
      const bonus = Math.round(1500 * cfg().scoreMult);
      state.score += bonus;
      state.bossesSlain++;
      state.nextBossAt = state.fixed + 10;
      if (state.sanity < state.maxSanity) state.sanity++;
      if (state.coffees < 3) state.coffees++;
      state.boss = null;
      saveBest();
      audio.bossWin();
      flashAllNodes();
      showToast(`BOSS DEFEATED! +${bonus} & +1 Sanity ☕`, "good");
      logSlack(`🏆 Mitigated ${b.name}! (+${bonus} pts, +1 sanity, +1 espresso)`, "good");
    }
    renderBoss();
    updateHUD();
  } else {
    state.combo = 1;
    state.sanity--;
    state.lastCause = `Wrong runbook step (${actionId.replace("_", " ")}) during "${b.name}".`;
    audio.wrong();
    triggerShake();
    logSlack(`✗ Wrong boss step! Sanity -1`, "bad");
    updateHUD();
    if (state.sanity <= 0) gameOver();
  }
}

function pickChoices(correctId) {
  const wrong = ACTIONS.filter((a) => a.id !== correctId)
    .sort(() => Math.random() - 0.5)
    .slice(0, 2);
  const correct = ACTIONS.find((a) => a.id === correctId);
  return [correct, ...wrong].sort(() => Math.random() - 0.5);
}

function spawnIncident(forcedNode = null, cascadeFrom = null) {
  if (state.incidents.length >= cfg().maxOpen) return;
  const candidates = forcedNode ? INCIDENT_POOL.filter((i) => i.node === forcedNode) : INCIDENT_POOL;
  const tpl = candidates[Math.floor(Math.random() * candidates.length)];
  const difficulty = Math.min(state.elapsed / 90, 1);
  const ttl = Math.max(cfg().ttlMin, cfg().ttlBase - difficulty * 4.2);
  const inc = {
    id: state.nextId++,
    ...tpl,
    ttl,
    remaining: ttl,
    choices: pickChoices(tpl.action),
  };
  state.incidents.push(inc);
  audio.spawn();
  if (cascadeFrom) {
    logSlack(`⚡ CASCADE from ${cascadeFrom} → ${inc.node}: ${inc.title}`, "bad");
  } else {
    logSlack(`${inc.sev} @${inc.node}: ${inc.title}`, inc.sev === "P0" ? "bad" : "warn");
  }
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
    const pts = Math.round((100 + inc.remaining * 18) * state.combo * cfg().scoreMult);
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
    saveBest();
    if (!state.boss && state.fixed >= state.nextBossAt) {
      spawnBoss();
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
  state.boss = null;
  if (state.raf) cancelAnimationFrame(state.raf);
  coffeeBanner.classList.add("hidden");
  bossBannerEl.classList.add("hidden");
  appEl.classList.remove("coffee-active", "boss-mode");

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
  el("pm-bosses").textContent = state.bossesSlain;
  el("pm-combo").textContent = `x${state.maxCombo}`;

  const summary = [
    `🚨 Post-Mortem [${cfg().label}]: ${rank.title}`,
    `• Score: ${state.score.toLocaleString("en-US")} (Best: ${state.best.toLocaleString("en-US")})`,
    `• Survived: ${state.elapsed.toFixed(1)}s | Fixed: ${state.fixed} | Bosses: ${state.bossesSlain} | Max Combo: x${state.maxCombo}`,
    `• Root cause: ${state.lastCause || rank.cause}`,
    `• Action item: never merge to main after Friday 16:59.`,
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
  checkActProgression();

  state.dramaTimer -= rawDt;
  if (state.dramaTimer <= 0) {
    state.dramaTimer = 11 + Math.random() * 6;
    logSlack(SLACK_DRAMA[Math.floor(Math.random() * SLACK_DRAMA.length)], "lore");
  }

  if (state.boss) {
    state.boss.remaining -= dt;
    bossTimerEl.textContent = `${Math.max(0, state.boss.remaining).toFixed(1)}s`;
    bossHpFillEl.style.width = `${Math.max(0, (state.boss.remaining / state.boss.ttl) * 100)}%`;
    if (state.boss.remaining <= 0) {
      const name = state.boss.name;
      state.boss = null;
      state.nextBossAt = state.fixed + 10;
      state.sanity -= 2;
      state.combo = 1;
      state.breaches += 2;
      state.lastCause = `Failed to contain SEV-0 Boss: "${name}".`;
      audio.breach();
      triggerShake();
      showToast(`BOSS FAILED: ${name} (-2 Sanity)`, "bad");
      logSlack(`💥 Failed to mitigate ${name}! Sanity -2`, "bad");
      renderBoss();
      if (state.sanity <= 0) {
        gameOver();
        return;
      }
    }
  }

  state.spawnTimer -= dt;
  const spawnInterval = Math.max(cfg().spawnMin, cfg().spawnBase - state.elapsed * 0.025) * (state.boss ? 1.55 : 1);
  if (state.spawnTimer <= 0) {
    spawnIncident();
    state.spawnTimer = spawnInterval;
  }

  for (let i = state.incidents.length - 1; i >= 0; i--) {
    const inc = state.incidents[i];
    inc.remaining -= dt;
    if (inc.remaining <= 0) {
      const failedNode = inc.node;
      state.incidents.splice(i, 1);
      state.breaches++;
      state.combo = 1;
      state.sanity--;
      state.lastCause = `SLA breached on ${failedNode.toUpperCase()}: "${inc.title}".`;
      audio.breach();
      triggerShake();
      logSlack(`💥 SLA BREACH on ${failedNode}! Sanity -1`, "bad");
      if (state.sanity <= 0) {
        renderQueue();
        gameOver();
        return;
      }
      if (Math.random() < cfg().cascadeChance) {
        const nodeObj = NODES.find((n) => n.id === failedNode);
        const neighbor = nodeObj.neighbors[Math.floor(Math.random() * nodeObj.neighbors.length)];
        spawnIncident(neighbor, failedNode);
      }
    }
  }

  renderQueue();
  updateHUD();
  state.raf = requestAnimationFrame(tick);
}

function startGame() {
  const modeCfg = cfg();
  Object.assign(state, {
    running: true,
    incidents: [],
    nextId: 1,
    selectedIdx: 0,
    score: 0,
    best: Number(localStorage.getItem(modeCfg.bestKey) || "0"),
    combo: 1,
    maxCombo: 1,
    fixed: 0,
    bossesSlain: 0,
    nextBossAt: 10,
    boss: null,
    breaches: 0,
    sanity: modeCfg.sanity,
    maxSanity: modeCfg.sanity,
    elapsed: 0,
    actIdx: 0,
    dramaTimer: 11,
    spawnTimer: 0.4,
    coffees: 1,
    coffeesUsed: 0,
    slowUntil: 0,
    lastCause: "",
  });
  actPillEl.textContent = ACTS[0].pill;
  storyTextEl.textContent = ACTS[0].text;
  slackEl.innerHTML = "";
  logSlack(`Shift started [${modeCfg.label}]. Nobody touch prod.`, "warn");
  logSlack(ACTS[0].slack, "lore");
  el("overlay-start").classList.add("hidden");
  el("overlay-gameover").classList.add("hidden");
  bossBannerEl.classList.add("hidden");
  coffeeBanner.classList.add("hidden");
  appEl.classList.remove("coffee-active", "boss-mode");
  renderQueue();
  updateHUD();
  state.lastFrame = performance.now();
  state.raf = requestAnimationFrame(tick);
}

// Difficulty picker
for (const btn of document.querySelectorAll(".mode-btn")) {
  btn.addEventListener("click", () => {
    state.mode = btn.dataset.mode;
    state.best = Number(localStorage.getItem(cfg().bestKey) || "0");
    for (const other of document.querySelectorAll(".mode-btn")) {
      other.classList.toggle("active", other === btn);
    }
    updateHUD();
  });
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
  const key = e.key.toUpperCase();
  if (!state.running) {
    if (key === "ENTER" || key === " ") {
      const startOpen = !el("overlay-start").classList.contains("hidden");
      const overOpen = !el("overlay-gameover").classList.contains("hidden");
      if (startOpen || overOpen) {
        e.preventDefault();
        startGame();
      }
    }
    return;
  }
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
  if (!matched) return;
  if (state.boss) {
    handleBossAction(matched.id);
    return;
  }
  if (state.incidents[state.selectedIdx]) {
    resolveIncident(state.incidents[state.selectedIdx].id, matched.id);
  }
});

renderNodes();
updateHUD();
