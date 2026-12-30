"use strict";
const query = new URLSearchParams(location.search);
const mode = query.get("mode") || "blackout";
const career = mode === "career" || mode === "blackout";
const doubleFault = mode === "blackout";
const seed = /^\d{1,8}$/.test(query.get("seed"))
  ? Number(query.get("seed"))
  : Math.floor(Math.random() * 1e7);
const practice = catalog.find((c) => c.id === query.get("case"));
let stateSeed;
function shuffled(list) {
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    stateSeed = (Math.imul(stateSeed, 1664525) + 1013904223) >>> 0;
    const j = stateSeed % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
function campaign() {
  return catalog.map((primary, i) => {
    stateSeed = seed + i;
    const partner = shuffled(
      catalog.filter((c) => c.service !== primary.service),
    )[0];
    const list = doubleFault ? [primary, partner] : [primary];
    return {
      faults: list,
      fix: primary.id,
      cause: list.map((c) => c.cause).join(" + "),
      lesson: list.map((c) => c.lesson).join(" "),
      hint: "Buka Services. Bandingkan trace lambat dengan metrik tiap service. Pastikan host yang teriak memang melayani request.",
    };
  });
}
let completed = new Set();
try {
  const saved = JSON.parse(localStorage.getItem("oc.v4.completed"));
  completed = new Set(
    catalog.filter((c) => saved?.includes(c.id)).map((c) => c.id),
  );
} catch {
  /* session-only progress */
}
function badge() {
  const n = completed.size;
  const rank =
    n >= 20 ? "Principal" : n >= 12 ? "Staff" : n >= 5 ? "Senior" : "Junior";
  return rank + " SRE · " + n + "/20";
}
function setupRotation() {
  const picker = $("picker");
  picker.hidden = false;
  $("rank").textContent = badge();
  for (const c of catalog)
    $("case").add(
      new Option(
        (completed.has(c.id) ? "✓ " : "") + c.id + " · " + c.page,
        c.id,
      ),
    );
  $("case").value = practice?.id || "";
  $("introTitle").textContent = doubleFault
    ? "Dua insiden. Satu pager."
    : "Malam pertama di rotasi.";
  $("intro").querySelector("small").textContent = doubleFault
    ? "● SEV-0 / BLACKOUT"
    : "● SEV-1 / CAREER";
  $("brief").textContent = doubleFault
    ? "Dua service terganggu. Jaga antrean dan batas 15.000 request gagal. Verifikasi saran tim sebelum bertindak."
    : "Investigasi 20 insiden. Setiap diagnosis tepat setelah recovery menambah progress. Perubahan yang salah bisa bikin metrik hijau sementara.";
  $("start").textContent = "Angkat pager →";
  $("mode").href = doubleFault ? "?mode=career" : "?mode=blackout";
  $("mode").textContent = doubleFault
    ? "Career · 20 kasus"
    : "SEV-0 · Blackout";
  $("careerLink").textContent = "Classic";
  $("careerLink").href = "index.html?mode=classic";
  $("extra").href = "index.html?mode=weekend";
  $("extra").textContent = "Weekend";
  $("review").querySelector("h2").textContent = doubleFault
    ? "Pilih dua penyebab awal"
    : "Pilih penyebab awal";
  $("view").hidden = false;
  $("severity").textContent = doubleFault
    ? "SEV-0 / BLACKOUT"
    : "SEV-1 / CAREER";
  document.title =
    "On-Call Survivor · " + (doubleFault ? "Blackout" : "Career");
  $("cmd").placeholder = "logs checkout --tail 5";
  $("check").textContent = "Probe end-to-end × 100";
}
let candidates, serviceSamples, rebound, decoy;
function initRotation(index) {
  stateSeed = seed + index;
  rebound = 0;
  serviceSamples = new Map();
  const others = shuffled(catalog.filter((c) => !faults().includes(c)));
  const distractors = others.filter((c) =>
    faults().some((f) => f.service === c.service),
  );
  candidates = shuffled(
    [...new Set([...faults(), ...distractors, ...others])].slice(
      0,
      doubleFault ? 6 : 5,
    ),
  );
  decoy = shuffled([
    "analytics CPU 99%",
    "backup disk 96%",
    "staging cert expired",
    "reporting queue 9000",
  ])[0];
  $("run").textContent = "Seed " + seed + " · " + badge();
  $("services").replaceChildren(new Option("Overview", ""));
  $("changes").replaceChildren();
  $("choices").replaceChildren();
  for (const c of candidates) {
    if (!serviceSamples.has(c.service)) {
      serviceSamples.set(c.service, []);
      $("services").add(new Option(c.service, c.service));
    }
    actions[c.id] = [c.remedy, c.risk, 2 + (Number(c.id.slice(1)) % 3)];
    addChange(c.id);
  }
  addChange("shed");
  if (doubleFault) addChange("cap");
  const selected = new Set();
  for (const c of shuffled(candidates)) {
    const b = button("choices", c.cause, () => {
      if (selected.has(c)) selected.delete(c);
      else selected.add(c);
      b.setAttribute("aria-pressed", selected.has(c));
      submit.disabled = selected.size !== faults().length;
    });
    b.setAttribute("aria-pressed", "false");
  }
  const submit = button("choices", "Kirim diagnosis", () =>
    finish(
      faults().every((c) => selected.has(c))
        ? incident
        : { cause: [...selected].map((c) => c.cause).join(" + ") },
    ),
  );
  submit.className = "go";
  submit.disabled = true;
  $("tools").replaceChildren();
  for (const [label, cmd] of Object.entries({
    Services: "services",
    Logs: "logs checkout --tail 8",
    Trace: "trace latest",
    Metrics: "metrics all",
    Hosts: "hosts status",
    Queue: "queue status",
    Help: "help",
  }))
    button("tools", label, () => inspect(cmd));
  $("replay").href =
    "?mode=" + mode + "&case=" + faults()[0].id + "&seed=" + seed;
  $("output").textContent =
    "Mulai dari Services atau Logs. Query adalah snapshot. Ketik help untuk sintaks.";
  say(
    "@pager",
    faults()[0].page + " · 100 req/s · " + $("severity").textContent,
  );
  say("@infra", "ALERT · " + decoy);
  say(
    "@support",
    doubleFault ? faults()[1].page : "Bisa kasih update dampak ke pengguna?",
  );
}
function advise() {
  const guess = candidates.find((c) => !changes.has(c.id));
  if (guess)
    say(
      "@engineer",
      "Gue curiga " +
        guess.cause +
        ". Coba " +
        guess.remedy +
        "? Belum cek trace.",
    );
}
function changed(key) {
  if (key === "shed" || key === "cap") return;
  if (!faults().some((c) => c.id === key)) {
    rebound = t + 3;
    say(
      "@canary",
      "Traffic canary turun. Grafik terlihat sehat, full load kembali dalam 45s.",
    );
  } else if (!doubleFault) fixed = t;
}
function campaignSample(pressure) {
  const broken = faults().filter(active);
  const hidden = t < rebound;
  if (rebound && t === rebound && (broken.length || storm)) {
    say("@pager", "RELAPSE • Full traffic kembali, probe gagal.");
    fx.beep(250, 0.35, "triangle", 0.1, 70);
  }
  const error = broken.reduce(
    (v, c) => v + 10 + ((Number(c.id.slice(1)) * 3) % 10),
    storm ? 18 : 0,
  );
  metrics =
    fixed !== null || hidden
      ? [0.2, 190, 32, backlog]
      : [
          Math.max(1, Math.round(error * pressure)),
          Math.round((storm ? 3600 : 1800) * pressure),
          broken.some((c) => ["S04", "S02", "S09"].includes(c.id)) ? 162 : 32,
          doubleFault ? backlog : Math.round(240 * pressure),
        ];
  for (const [name, samples] of serviceSamples) {
    const c = broken.find((f) => f.service === name);
    const latest =
      c && !hidden
        ? [
            Math.round((10 + (Number(c.id.slice(1)) % 10)) * pressure),
            Math.round(1540 * pressure),
          ]
        : [0.1, 75 + (t % 4) * 6];
    if (!samples.length) for (let i = 0; i < 6; i++) samples.push([0.1, 75]);
    samples.push(latest);
    if (samples.length > 36) samples.shift();
  }
}
function showService() {
  const name = $("services").value;
  const samples = serviceSamples.get(name);
  for (let i = 0; i < 2; i++) {
    const card = graphs[i];
    card.querySelector("small").textContent =
      (name ? name.toUpperCase() + " · " : "") + labels[i];
    if (samples) drawLine(card, samples, i);
  }
}
function drillQuery(cmd) {
  const names = [...serviceSamples.keys()];
  const live = faults().filter(active);
  const rows = names.map((name) => {
    const c = live.find((f) => f.service === name);
    const status = c ? c.log : "OK";
    return { name, c, status };
  });
  const logs = cmd.match(/^logs ([a-z]+)(?: --tail ([1-9]|[1-4]\d|50))?$/);
  const trace = cmd.match(/^trace (latest|req-\d+)$/);
  const detail = cmd.match(/^metrics ([a-z]+)$/);
  let result, category;
  if (cmd === "services") {
    result = rows
      .map(
        ({ name }, i) =>
          name +
          " · req-" +
          (100 + i) +
          " · " +
          serviceSamples.get(name).at(-1)[1] +
          "ms",
      )
      .join("\n");
    category = "services";
  } else if (logs && (logs[1] === "checkout" || names.includes(logs[1]))) {
    const lines = rows.flatMap(({ name, status }, i) =>
      logs[1] === "checkout" || logs[1] === name
        ? ["req-" + (100 + i) + " " + name + " " + status]
        : [],
    );
    result = lines.slice(-Number(logs[2] || 50)).join("\n");
    category = "logs";
  } else if (trace) {
    const i =
      trace[1] === "latest"
        ? Math.max(
            0,
            rows.findIndex((r) => r.c),
          )
        : Number(trace[1].slice(4)) - 100;
    const row = rows[i];
    if (row) {
      result =
        "req-" +
        (100 + i) +
        " → " +
        row.name +
        " → " +
        (row.c?.trace || "OK 75ms");
      category = "trace";
    }
  } else if (detail && (detail[1] === "all" || names.includes(detail[1]))) {
    result = candidates
      .filter((c) => detail[1] === "all" || detail[1] === c.service)
      .map((c) => {
        const bad = live.includes(c);
        return (
          c.service +
          " / " +
          c.measure +
          " " +
          (bad ? c.degraded : c.normal) +
          (bad ? "\n  " + c.evidence : " · baseline")
        );
      })
      .join("\n");
    category = "metrics";
  } else if (cmd === "hosts status") {
    result = decoy + " · outside serving fleet\nprod-id → " + names.join(", ");
    category = "hosts";
  } else if (cmd === "queue status") {
    result = doubleFault
      ? "retry jobs " +
        backlog +
        " · storm " +
        storm +
        " · trip 900 / release <300\npolicy " +
        (changes.has("cap") ? "limited" : "automatic")
      : "Pending requests " + metrics[3] + " · cek metrik tiap service";
    category = "queue";
  }
  if (category && !ended) {
    reads.add(category);
    timeline.push(stamp() + " $ " + cmd);
  }
  $("output").textContent =
    stamp() +
    " $ " +
    cmd +
    "\n" +
    (result ??
      (cmd === "help" ? "" : "Query tidak valid. ") +
        "services | logs <service> [--tail 1..50]\ntrace latest | trace req-100\nmetrics all | metrics <service>\nhosts status | queue status\nService: checkout, " +
        names.join(", "));
  $("output").scrollTop = 0;
}
function careerReview(answer) {
  const correct = answer === incident;
  if (correct) {
    faults().forEach((c) => completed.add(c.id));
    try {
      localStorage.setItem("oc.v4.completed", JSON.stringify([...completed]));
    } catch {}
  }
  $("run").textContent = "Seed " + seed + " · " + badge();
  const note = document.createElement("p");
  note.textContent =
    badge() +
    " · " +
    faults()
      .map((c) => c.id)
      .join(" / ") +
    " · " +
    (correct
      ? "Diagnosis tepat."
      : answer
        ? "Pilihan lu: " + answer.cause
        : "Handoff sebelum diagnosis.") +
    " Alert " +
    decoy +
    " di luar jalur request.";
  $("report").querySelector("h1").after(note);
  const menu = document.createElement("a");
  menu.href = "index.html?mode=" + mode;
  menu.textContent = "Pilih kasus lain →";
  note.append(document.createElement("br"), menu);
}
