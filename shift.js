"use strict";
const $ = (id) => document.getElementById(id);
const cases = [
  {
    cause: "Regresi pool di checkout v42",
    fix: "rollback",
    hint: "Bandingin waktu tunggu pool per versi. Ada pod lama yang masih serving.",
    lesson:
      "v42 menurunkan pool dari 40 ke 4 koneksi per pod. Request antre di aplikasi sementara Postgres longgar. Tambahkan load test dan canary gate untuk pool wait.",
  },
  {
    cause: "Transaksi batch menahan row lock",
    fix: "abort",
    hint: "Cek blocking PID, owner, dan umur transaksi di database.",
    lesson:
      "Batch settlement menahan row lock saat menunggu file eksternal. Worker checkout habis menunggu lock. Pisahkan I/O dari transaksi dan pasang batas idle transaction.",
  },
  {
    cause: "Timeout di payment rail A",
    fix: "route",
    hint: "Bandingin durasi span outbound dan status kedua rail.",
    lesson:
      "Rail A timeout. Retry menambah beban sementara B sehat. Batasi retry dan siapkan failover. Rekonsiliasi transaksi berstatus unknown sebelum mencoba ulang.",
  },
];
const actions = {
  rollback: [
    "Rollback v42",
    "Kembali ke v41 di semua pod. Fitur promo baru ikut mati. Rolling update bisa menurunkan kapasitas.",
    4,
  ],
  abort: [
    "Stop batch #842",
    "Batalkan transaksi batch settlement di sandbox. Settlement tertunda dan perlu dijadwalkan ulang. Tidak membatalkan transaksi pelanggan.",
    2,
  ],
  route: [
    "Fail over → B",
    "Alihkan request baru ke B. Biaya naik 30%. Transaksi lama tetap perlu rekonsiliasi.",
    3,
  ],
  restart: [
    "Restart pods",
    "Restart seluruh checkout sekaligus. Kapasitas turun selama warm-up. Config dan dependency tetap sama.",
    3,
  ],
  shed: [
    "Pause promo traffic",
    "Tunda 35% traffic di waiting room. Mengurangi beban sementara. Traffic kembali otomatis setelah 2 menit.",
    1,
  ],
};
const commands = {
  Logs: "logs checkout",
  Trace: "trace latest",
  Deploys: "deploy history",
  Pods: "kubectl get pods",
  Postgres: "db activity",
  Rails: "rails status",
};
const hardcore = career ? doubleFault : mode !== "weekend";
const limit = 15000;
const pairs = [
  [0, 1],
  [0, 2],
  [1, 2],
].map((indices) => {
  const faults = indices.map((i) => cases[i]);
  return {
    faults,
    cause: faults.map((c) => c.cause).join(" + "),
    lesson: faults.map((c) => c.lesson).join(" "),
    hint: "Bandingkan trace dengan probe dependency langsung. Alert host belum tentu dari cluster checkout.",
  };
});
const rotation = career ? campaign() : hardcore ? pairs : cases;
let backlog, storm, missedUpdate, peak;
if (hardcore) {
  $("severity").textContent = "SEV-0 / HARDCORE";
  $("budget").hidden = false;
  $("intro").querySelector("small").textContent =
    "● SEV-0 / HARDCORE · SABTU 02.13 WIB";
  $("start").textContent = "Angkat pager SEV-0 →";
  $("review").querySelector("h2").textContent = "Dua penyebab awalnya apa?";
  $("introTitle").textContent = "Checkout tumbang. Lu on-call.";
  $("brief").textContent =
    "Dua gangguan bersamaan. Alert bisa menyesatkan. Kalau retry menumpuk, pemulihan ikut tertahan. Jaga total request gagal di bawah 15.000 sampai resolve.";
  $("mode").textContent = "SEV-1 · Weekend Shift";
  $("mode").href = "index.html?mode=weekend";
  actions.cap = [
    "Limit retries",
    "Batasi retry otomatis sampai shift berakhir. Request yang gagal perlu dicek manual. Antrean lama tetap diproses.",
    2,
  ];
  commands.Queue = "queue status";
  commands.Hosts = "hosts status";
} else {
  document.title = "On-Call Survivor · Weekend Shift";
}
if (career) setupRotation();
function faults() {
  return incident.faults || [incident];
}
function active(c) {
  return faults().includes(c) && !changes.has(c.fix);
}
function cascade() {
  const throttled = changes.has("cap") || t < shedUntil;
  const unresolved = faults().some(active);
  const delta = throttled ? -220 : storm ? 95 : unresolved ? 70 : -140;
  backlog = Math.max(0, Math.min(1600, backlog + delta));
  peak = Math.max(peak, backlog);
  if (!storm && backlog >= 900) {
    storm = true;
    say(
      "@pager",
      "SEV-0 • Worker pool saturated. Retry traffic > fresh traffic.",
    );
    fx.beep(220, 0.6, "triangle", 0.1, 70);
  }
  if (storm && backlog < 300) {
    storm = false;
    say("@queue", "Worker pool kembali di bawah ambang saturasi.");
  }
  if (!unresolved && !storm && backlog === 0 && !pending && fixed === null) {
    fixed = t;
    $("confirm").close();
    say("@ops", "Queue kosong. Mulai observasi recovery.");
  }
}

const labels = ["FAILURES %", "P95 MS", "DB SESSIONS", "QUEUE"];
const graphs = labels.map((name, i) => {
  const card = document.createElement("article");
  card.innerHTML =
    "<small>" +
    name +
    '</small><strong></strong><svg viewBox="0 0 200 38" preserveAspectRatio="none" aria-hidden="true"><polyline fill="none" stroke="' +
    ["#ff7785", "#ffbf73", "#67baff", "#59e5c0"][i] +
    '" stroke-width="2"/></svg>';
  $("stats").append(card);
  return card;
});
let incident,
  t,
  ack,
  lastPost,
  paged,
  paused,
  ended,
  pending,
  fixed,
  stable,
  probe,
  loss,
  waiting,
  shedUntil,
  metrics,
  historyData,
  changes,
  timeline,
  reads,
  chosen,
  late,
  restoredPost,
  firstChange;
const fx = new SynthAudio();
// Embedded MP3 keeps direct file:// launches working without a fetch.
let musicOn = true;
let playing = false;
let playback = Promise.resolve();
let musicContext, volume, source;
function mix() {
  $("music").setAttribute("aria-pressed", musicOn);
  $("music").textContent = musicOn ? "Musik ON" : "Musik OFF";
  $("sfx").setAttribute("aria-pressed", fx.enabled);
  $("sfx").textContent = fx.enabled ? "SFX ON" : "SFX OFF";
  if (!musicOn || paused || ended) {
    if (playing) playback = playback.then(() => musicContext.suspend());
    playing = false;
    return;
  }
  if (!musicContext) {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio || typeof scoreMP3 === "undefined") return disableMusic();
    musicContext = new Audio();
    volume = musicContext.createGain();
    volume.gain.value = 0;
    volume.connect(musicContext.destination);
    const bytes = Uint8Array.from(atob(scoreMP3), (c) => c.charCodeAt(0));
    musicContext
      .decodeAudioData(bytes.buffer)
      .then((buffer) => {
        source = musicContext.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        source.connect(volume);
        source.start();
      })
      .catch(disableMusic);
  }
  if (!playing)
    playback = playback.then(() => musicContext.resume()).catch(disableMusic);
  playing = true;
  const level =
    fixed !== null ? 0.065 : ack === null || pending || late ? 0.36 : 0.23;
  volume.gain.setTargetAtTime(level, musicContext.currentTime, 0.12);
}
function disableMusic() {
  musicOn = false;
  mix();
}
$("music").onclick = () => {
  musicOn = !musicOn;
  mix();
};
$("sfx").onclick = () => {
  fx.enabled = !fx.enabled;
  if (!fx.enabled) fx.stop();
  else if (!paused) fx.beep(640, 0.1);
  mix();
};
function ring() {
  for (const delay of [0, 0.16, 0.42, 0.58])
    fx.beep(960, 0.12, "triangle", 0.085, 720, delay);
}

function button(parent, text, click) {
  const b = document.createElement("button");
  b.textContent = text;
  b.onclick = click;
  $(parent).append(b);
  return b;
}
function stamp(n = t) {
  return new Date((7980 + n * 15) * 1000).toISOString().slice(11, 19);
}
function say(who, text) {
  if (t && who !== "@you" && who !== "@probe") {
    if (who === "@pager" && ack === null) ring();
    else if (who === "@lead") fx.beep(420, 0.35, "triangle", 0.08, 190);
    else fx.beep(610, 0.15, "sine", 0.055, 880);
  }
  const line = document.createElement("div");
  const name = document.createElement("b");
  name.textContent = stamp() + " " + who + " ";
  line.append(name, text);
  $("feed").append(line);
  $("feed").scrollTop = $("feed").scrollHeight;
  timeline.push(line.textContent);
}
function init(index) {
  resetTimer();
  incident = rotation[index];
  peak = backlog = hardcore ? 200 : 0;
  storm = missedUpdate = false;
  t = stable = loss = waiting = shedUntil = 0;
  ack = lastPost = paged = pending = fixed = probe = chosen = null;
  paused = ended = late = restoredPost = false;

  fx.stop();
  ring();
  firstChange = null;
  timeline = [];
  changes = new Set();
  reads = new Set();
  historyData = Array.from({ length: 6 }, () => [0.2, 190, 32, 0]);
  $("feed").replaceChildren();
  $("report").hidden = true;
  $("pause").textContent = "Jeda";
  $("output").textContent =
    "Pilih sumber bukti atau ketik help. Output berupa snapshot. Jalankan ulang untuk refresh.";
  $("cmd").value = "";
  if (career) initRotation(index);
  else {
    say(
      "@pager",
      "Checkout 5xx >5% selama 2 menit. 100 req/s. Region Jakarta.",
    );
    say(
      "@support",
      "Ada pembeli yang sudah klik bayar dua kali. Aman buat retry?",
    );
    if (hardcore)
      say("@infra", "CRITICAL • node-17 CPU 99%. Cek sebelum restart.");
  }
  sample();
  // The pager fires after eight 15-second samples above threshold.
  historyData.splice(
    6,
    0,
    ...Array.from({ length: 8 }, (_, i) =>
      metrics.map((value) => Math.round(value * (0.65 + i * 0.04))),
    ),
  );
  render();
  window.scrollTo(0, 0);
}
function sample() {
  const load = t < shedUntil;
  const pressure =
    Math.min(1.65, 1 + t / 50) * (load ? 0.55 : changes.has("cap") ? 0.8 : 1);
  if (career) campaignSample(pressure);
  else {
    const deploy = active(cases[0]),
      db = active(cases[1]),
      rail = active(cases[2]);
    const base = (deploy ? 17 : 0) + (db ? 21 : 0) + (rail ? 14 : 0);
    const error = Math.round((base + (storm ? 18 : 0)) * pressure);
    metrics =
      fixed !== null
        ? [0.2, 180 + (t % 5) * 12, 32, Math.max(0, metrics[3] - 180)]
        : [
            Math.max(error, 1),
            Math.round(2600 * pressure) + (t % 4) * 57,
            Math.min(200, Math.round((db ? 162 : deploy ? 28 : 50) * pressure)),
            Math.round(260 * pressure),
          ];
    if (pending?.key === "restart") metrics = [72, 4800, 14, 650];
    else if (pending?.key === "rollback") metrics[0] += 4;
    if (hardcore) metrics[3] = backlog;
  }
  historyData.push(metrics);
  if (historyData.length > 36) historyData.shift();
}
function drawLine(card, data, i) {
  card.querySelector("strong").textContent = data.at(-1)[i];
  const max = Math.max(1, ...data.map((m) => m[i]));
  card
    .querySelector("polyline")
    .setAttribute(
      "points",
      data
        .map((m, j) =>
          [(j * 200) / (data.length - 1), 36 - (34 * m[i]) / max].join(","),
        )
        .join(" "),
    );
}
$("services").onchange = render;
function render() {
  mix();
  if (hardcore) {
    $("remaining").textContent =
      Math.max(0, limit - loss).toLocaleString() + " request tersisa";
    $("damage").max = limit;
    $("damage").value = Math.min(limit, loss);
  }
  $("clock").textContent = stamp();
  $("impact").textContent =
    loss.toLocaleString() +
    " failed since page · " +
    waiting.toLocaleString() +
    " sent to waiting room";
  $("headline").textContent = ended
    ? "Shift selesai"
    : paused
      ? "Shift dijeda"
      : fixed !== null
        ? "Monitoring recovery"
        : hardcore && storm
          ? "Retry storm · workers saturated"
          : hardcore && !faults().some(active)
            ? "Draining queue"
            : career
              ? t < rebound
                ? "Canary hijau · tunggu full traffic"
                : faults().find(active)?.page || "Draining queue"
              : "Checkout failures above 5%";
  const recovering = fixed !== null;
  const step = $("step");
  step.hidden = true;
  let hint;
  if (ended) hint = "Baca post-mortem di bawah.";
  else if (paused) hint = "Klik Lanjut untuk meneruskan shift.";
  else if (ack === null)
    hint = recovering
      ? "Metrik pulih. Klik Acknowledge untuk lanjut verifikasi."
      : "Pager belum dijawab";
  else if (recovering && stable < 4)
    hint =
      "Perubahan prod dikunci. Probe siap dalam " +
      (4 - stable) * 15 +
      " detik simulasi.";
  else if (recovering) {
    const target = $(
      probe === null ? "check" : !restoredPost ? "post" : "resolve",
    );
    hint =
      probe === null
        ? "Stabil 60 detik. Verifikasi checkout."
        : !restoredPost
          ? "Probe sehat. Kabari tim."
          : "Pemulihan terverifikasi.";
    step.textContent = target.textContent + " →";
    step.onclick = () => target.click();
    step.hidden = false;
  } else
    hint = late
      ? "Tim menunggu update."
      : "Investigasi incident · " + (900 - t * 15) + "s sampai handoff";
  $("next").textContent = hint;
  graphs.forEach((card, i) => {
    drawLine(card, historyData, i);
  });
  if (career) showService();
  const blocked = ended || paused;
  $("ack").disabled = blocked || ack !== null;
  $("ack").textContent = ack === null ? "Acknowledge" : "✓ ACK " + stamp(ack);
  $("page").disabled = blocked || paged !== null;
  $("post").disabled = $("check").disabled = blocked;
  $("resolve").disabled =
    blocked || ack === null || probe === null || !restoredPost;
  $("pause").disabled = ended;
  $("pending").textContent = pending
    ? actions[pending.key][0] + " · " + (pending.due - t) * 15 + "s tersisa"
    : t < shedUntil
      ? "Waiting room aktif · " + (shedUntil - t) * 15 + "s"
      : recovering && !blocked
        ? $("next").textContent
        : "";
  for (const b of $("changes").children)
    b.disabled =
      blocked || !!pending || fixed !== null || changes.has(b.dataset.key);
}
function tick() {
  if (ended || paused || $("intro").open || $("review").open) return;
  t++;
  if (ack === null && t % 4 === 0 && t !== 8) ring();
  const rate = t <= shedUntil ? 65 : 100;
  loss += Math.round((metrics[0] * rate * 15) / 100);
  waiting += (100 - rate) * 15;
  if (t === shedUntil && t)
    say("@edge", "Promo kembali aktif. Waiting room dibuka bertahap.");
  if (t === 9 && ack === null)
    say("@pager", "ACK overdue. Incident commander ikut dipanggil.");
  if (t - (lastPost ?? 0) >= 12 && !late) {
    missedUpdate = late = true;
    say("@lead", "Tolong update dampak dan status sekarang.");
  }
  if (paged !== null && t === paged + 3)
    say(
      "@secondary",
      fixed === null
        ? incident.hint
        : "Pantau selama satu menit dan probe dari sisi pengguna.",
    );
  if (career && t === 3 && fixed === null) advise();
  if (!career && t === 6 && fixed === null)
    say(
      "@release",
      "Promo v42 mulai rollout jam 02.08. Ada korelasi per versi?",
    );
  if (t === 18 && fixed === null)
    say("@support", "Antrean tiket makin panjang. Perlu pause promo?");
  if (pending && pending.due <= t) {
    const key = pending.key;
    changes.add(key);
    pending = null;
    if (key === "shed") shedUntil = t + 8;
    if (career) changed(key);
    else if (!hardcore && key === incident.fix) fixed = t;
    say(
      "@ops",
      actions[key][0] + " selesai. Cek metrik dan jalankan ulang query.",
    );
  }
  if (hardcore) cascade();
  sample();
  if (fixed !== null && t > fixed && metrics[0] < 1 && metrics[1] < 500)
    stable++;
  render();
  if (stable === 4) fx.beep(440, 0.45, "sine", 0.07, 880);
  if (t >= 60 || (hardcore && loss >= limit)) finish(null);
}
function inspect(input) {
  const cmd = input.trim().toLowerCase();
  if (career) return drillQuery(cmd);
  const deploy = active(cases[0]),
    db = active(cases[1]),
    rail = active(cases[2]);
  const version = changes.has("rollback") ? "v41" : "v42";
  const result = {
    "logs checkout":
      pending?.key === "restart"
        ? "gateway 503 upstream unavailable"
        : deploy
          ? "ERROR checkout v42 pool acquire timeout 2500ms\nWARN pool active=4 idle=0 waiting=87\nINFO checkout v41 POST /pay 200"
          : db
            ? "ERROR v41 SQLSTATE 55P03 lock timeout\nERROR v42 UPDATE inventory SET reserved=… timeout"
            : rail
              ? "WARN POST rail-a /authorize deadline exceeded\nWARN retry 2/2 status=unknown"
              : "INFO checkout 200 OK",
    "trace latest": deploy
      ? "POST /checkout 504\n ├ pool.acquire 2500ms\n └ SQL not started"
      : db
        ? "POST /checkout 504\n ├ pool.acquire 4ms\n └ UPDATE inventory 2496ms · Lock"
        : rail
          ? "POST /checkout 504\n ├ SELECT 6ms\n └ rail-a.authorize 2494ms · deadline"
          : "POST /checkout 200 · 172ms\n ├ SQL 9ms\n └ authorize 140ms",
    "deploy history":
      "01:45 settlement started · PID 842\n02:08 checkout v42 · promo enabled\n02:11 first SLO breach\n" +
      (changes.has("rollback")
        ? "Rollback complete · 12/12 v41"
        : deploy
          ? (db || rail
              ? "v41 2 pods · dependency errors"
              : "v41 2 pods · 0.2% errors") +
            " · pool 40\nv42 10 pods · " +
            metrics[0] +
            "% errors (fleet avg) · pool 4"
          : "v41 2 pods / v42 10 pods · similar error rates"),
    "kubectl get pods":
      "checkout " +
      version +
      " · " +
      (pending?.key === "restart" ? "0/12 Ready" : "12/12 Ready") +
      "\nCPU 37% · memory 48% · OOM 0\npool wait p95 " +
      (deploy ? "2500ms" : "4ms"),
    "db activity":
      "postgres-primary · " +
      metrics[2] +
      "/200 sessions\n" +
      (db
        ? "PID 842 settlement · idle in transaction since 01:45\nBlocked: checkout → 842 · inventory row 716\nwait_event=transactionid"
        : "No blocking PID · query p95 12ms") +
      "\nBatch: " +
      (changes.has("abort") ? "aborted" : "settlement"),
    "rails status":
      "Synthetic probes / last 15s\nA  " +
      (faults().includes(cases[2]) ? "timeouts 29% · p95 3s" : "OK · 130ms") +
      "\nB  OK · 160ms · capacity 150 rps\nActive: " +
      (changes.has("route") ? "B" : "A"),
  };
  if (hardcore) {
    result["hosts status"] =
      "node-17 · analytics / nightly export · CPU 99% · checkout pods: 0\ncheckout nodes · CPU 37% · no pressure";
    result["queue status"] =
      "Retry backlog: " +
      backlog +
      " jobs · saturation 900 · release <300\nWorkers: " +
      (storm ? "100% busy · retries starving fresh requests" : "healthy") +
      "\nRetry policy: " +
      (changes.has("cap") ? "limited" : "automatic") +
      " · promo: " +
      (t < shedUntil ? "paused" : "live");

    if (db && changes.has("rollback"))
      result["logs checkout"] = "ERROR v41 SQLSTATE 55P03 lock timeout";
    if (rail && changes.has("cap") && !deploy && !db)
      result["logs checkout"] =
        "WARN rail-a deadline exceeded · retry suppressed";
    if (storm)
      result["logs checkout"] +=
        "\nWARN retry-worker saturation · queue=" + backlog;
    if (!faults().some(active) && backlog) {
      result["logs checkout"] = "WARN retries pending · queue=" + backlog;
      result["trace latest"] = "POST /checkout · waiting for worker slot";
    }
  }
  if (pending?.key === "restart") {
    result["logs checkout"] = "gateway 503 upstream unavailable";
    result["trace latest"] = "Gateway 503 · no ready endpoints";
  }
  if (faults().includes(cases[2]) && fixed !== null)
    result["trace latest"] =
      "POST /checkout 200 · 181ms\n ├ SQL 9ms\n └ rail-b.authorize 160ms";
  if (Object.hasOwn(result, cmd) && !ended) {
    reads.add(cmd);
    timeline.push(stamp() + " $ " + cmd);
  }
  $("output").textContent =
    stamp() +
    " $ " +
    cmd +
    "\n" +
    (Object.hasOwn(result, cmd)
      ? result[cmd]
      : (cmd === "help" ? "" : "Command tidak tersedia. ") +
        "Sandbox commands:\n" +
        Object.values(commands).join("\n"));
  $("output").scrollTop = 0;
}
for (const [label, cmd] of Object.entries(commands))
  button("tools", label, () => inspect(cmd));
$("shell").onsubmit = (e) => {
  e.preventDefault();
  inspect($("cmd").value);
  $("cmd").value = "";
};
if (!career) Object.keys(actions).forEach(addChange);
function addChange(key) {
  const [name, warning, duration] = actions[key];
  button("changes", name, () => {
    chosen = key;
    $("title").textContent = name + " · " + duration * 15 + "s";
    $("warning").textContent = warning + " Jam simulasi tetap berjalan.";
    $("confirm").showModal();
  }).dataset.key = key;
}
$("apply").onclick = () => {
  $("confirm").close();
  if (firstChange === null) firstChange = reads.size;
  pending = { key: chosen, due: t + actions[chosen][2] };
  say("@you", "Started " + actions[chosen][0]);
  render();
};
$("cancel").onclick = () => $("confirm").close();
$("ack").onclick = () => {
  ack = t;
  fx.stop();
  fx.beep(380, 0.18, "sine", 0.06, 560);
  say("@you", "ACK. Gue pegang incident ini.");
  render();
};
$("page").onclick = () => {
  paged = t;
  say("@pager", "Secondary ETA 45s.");
  render();
};
$("post").onclick = () => {
  lastPost = t;
  if (probe !== null) restoredPost = true;
  say(
    "@you",
    metrics[0] +
      "% gagal · p95 " +
      metrics[1] +
      "ms. " +
      (probe !== null
        ? "Probe sehat. Checkout pulih."
        : fixed !== null
          ? "Monitoring."
          : "Investigasi berlangsung. Hindari retry sebelum cek status pembayaran."),
  );
  render();
};
$("check").onclick = () => {
  say(
    "@probe",
    stable >= 4
      ? career
        ? "100/100 OK · workflow verified"
        : "100/100 OK · payment IDs unique"
      : fixed !== null
        ? "Sampel sehat. Tunggu 60s stabil lalu ulangi."
        : Math.round(100 - metrics[0]) + "/100 OK · error masih tinggi",
  );
  if (stable >= 4 && probe === null) probe = t;
  render();
};
$("pause").onclick = () => {
  paused = !paused;
  if (paused) fx.stop();
  else fx.ensure();
  resetTimer();
  $("pause").textContent = paused ? "Lanjut" : "Jeda";
  render();
};
$("resolve").onclick = () => $("review").showModal();
if (!career)
  rotation.forEach((c) => button("choices", c.cause, () => finish(c)));
function finish(answer) {
  ended = true;
  fx.stop();
  fx.beep(answer ? 520 : 240, 0.55, "sine", 0.085, answer ? 1040 : 95);
  clearInterval(timer);
  $("confirm").close();
  $("review").close();
  render();
  const mistakes = [...changes].filter(
    (key) =>
      !faults().some((c) => c.fix === key) && key !== "shed" && key !== "cap",
  );
  const feedback = {
    restart: "Restart memutus kapasitas sementara penyebab tetap ada.",
    rollback:
      "Rollback menghilangkan promo. Gejala lintas versi menunjukkan dependency bersama.",
    route:
      "Failover menambah biaya tanpa mengatasi waktu tunggu sebelum request mencapai rail.",
    abort: "Batch dihentikan tanpa bukti lock. Settlement ikut tertunda.",
  };
  const score = [
    ack !== null && ack <= 8,
    !missedUpdate && lastPost !== null,
    firstChange >= 2,
    hardcore
      ? mistakes.length === 0
      : changes.size <= 2 && !changes.has("restart"),
    answer === incident,
  ];
  const names = [
    "Ack ≤2 menit",
    "Update tepat waktu",
    "Cek ≥2 sumber sebelum perubahan",
    hardcore
      ? "Tidak ada perubahan sia-sia"
      : "≤2 perubahan tanpa restart massal",
    "Diagnosis tepat",
  ];
  if (hardcore) {
    score.push(loss < limit / 2, peak < 900);
    names.push("Dampak <50% batas", "Cegah retry storm");
  }
  const follow = {
    cap: "Pulihkan retry bertahap setelah rekonsiliasi.",
    rollback: "Validasi promo sebelum rollout ulang.",
    route: "Rekonsiliasi pembayaran pending dan monitor biaya rail B.",
    abort: "Jadwalkan ulang settlement dan periksa konsistensi batch.",
    shed: "Pantau backlog waiting room.",
    restart: "Cek distribusi traffic setelah warm-up.",
  };
  const report = $("report");
  report.hidden = false;
  report.innerHTML =
    "<small>BLAMELESS REVIEW / " +
    stamp() +
    "</small><h1>" +
    (answer
      ? "Resolved"
      : hardcore && loss >= limit
        ? "Handoff · batas dampak terlewati"
        : "Handoff · waktu habis") +
    "</h1><h2>" +
    incident.cause +
    "</h2><p>" +
    incident.lesson +
    "</p><p>" +
    loss.toLocaleString() +
    " request gagal sejak page · " +
    waiting.toLocaleString() +
    " masuk waiting room · " +
    (fixed === null
      ? "Belum pulih"
      : "Metrik pulih setelah " + fixed * 15 + "s") +
    "</p><p>" +
    score.map((ok, i) => (ok ? "✓ " : "✗ ") + names[i]).join(" · ") +
    "</p><p>" +
    mistakes
      .map((k) => feedback[k] || actions[k][0] + " tidak mengatasi penyebab.")
      .join(" ") +
    "</p><h3>FOLLOW-UP</h3><p>" +
    ([...changes].map((k) => follow[k] || actions[k][1]).join(" ") ||
      "Eskalasi dan lampirkan bukti ke shift berikutnya.") +
    '</p><pre id="log"></pre>';
  if (hardcore) {
    const grade = !answer
      ? "HANDOFF"
      : score.every(Boolean)
        ? "S"
        : score.filter(Boolean).length >= 5
          ? "A"
          : "B";
    const summary = document.createElement("p");
    summary.textContent =
      "RANK " +
      grade +
      " · Peak queue " +
      peak +
      " · " +
      (peak >= 900
        ? "Retry storm menghabiskan worker. Batasi retry atau kurangi traffic sampai antrean turun."
        : "Antrean tetap di bawah ambang saturasi.") +
      (career
        ? ""
        : " CPU node-17 berasal dari export analytics di luar cluster checkout.");
    report.querySelector("h1").after(summary);
  }
  if (career) careerReview(answer);
  $("log").textContent = timeline.join("\n");
  button("report", "Shift berikutnya →", () =>
    init((rotation.indexOf(incident) + 1) % rotation.length),
  ).className = "go";
  report.scrollIntoView();
}
$("intro").oncancel = (e) => e.preventDefault();
$("intro").showModal();
$("start").onclick = () => {
  musicOn = fx.enabled = !$("silent").checked;
  $("intro").close();
  if (career) {
    const pick = catalog.findIndex((c) => c.id === $("case").value);
    init(pick < 0 ? seed % catalog.length : pick);
  } else init(Math.floor(Math.random() * rotation.length));
};
let timer;
function resetTimer() {
  clearInterval(timer);
  timer = setInterval(tick, 5000);
}
