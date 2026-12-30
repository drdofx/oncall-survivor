const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(pathToFileURL(__dirname + "/index.html").href);
    assert(
      await page.evaluate(() => hardcore && doubleFault && $("intro").open),
    );
    await page.click('#intro a[href="arcade.html"]');
    await page.click("#btn-start");
    await page.waitForSelector("#overlay-start", { state: "hidden" });
    await page.reload();
    await page.click('a[href="index.html?mode=weekend"]');
    await page.click("#start");
    await page.waitForFunction(
      () =>
        source?.loop &&
        musicContext.currentTime > 0.05 &&
        fx.ctx?.state === "running",
    );
    const seam = await page.evaluate(async () => {
      const buffer = source.buffer;
      const ctx = new OfflineAudioContext(1, 48000, 48000);
      const loop = ctx.createBufferSource();
      loop.buffer = buffer;
      loop.loop = source.loop;
      loop.connect(ctx.destination);
      loop.start(0, buffer.duration - 0.5);
      const data = (await ctx.startRendering()).getChannelData(0);
      return Math.min(
        ...Array.from({ length: 100 }, (_, i) =>
          Math.max(...data.subarray(i * 480, i * 480 + 480).map(Math.abs)),
        ),
      );
    });
    assert(seam > 0.001, "loop seam includes silence");
    await page.click("#music");
    await page.waitForFunction(
      () => musicContext.state === "suspended" && fx.enabled,
    );
    await page.click("#music");
    await page.click("#sfx");
    assert(
      await page.evaluate(
        () => musicContext.state === "running" && !fx.enabled,
      ),
    );
    await page.click("#sfx");
    await page.click("#pause");
    await page.waitForFunction(() => musicContext.state === "suspended");
    await page.click("#tools button");
    assert.match(await page.innerText("#output"), /logs checkout/);
    for (const width of [1280, 375]) {
      await page.setViewportSize({ width, height: 800 });
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    }
    await page.click("#pause");
    await page.evaluate(() => {
      fixed = t;
      render();
    });
    await page.waitForFunction(
      () => volume.gain.value < 0.1 && musicContext.state === "running",
    );
    await page.click("#pause");
    const reports = await page.evaluate(() => {
      const click = (id) => document.getElementById(id).click();
      const assert = (ok, msg) => {
        if (!ok) throw Error(msg);
      };
      const advance = (n) => {
        while (n--) tick();
      };
      const apply = (key) => {
        document.querySelector('[data-key="' + key + '"]').click();
        click("apply");
        advance(actions[key][2]);
      };
      tick();
      assert(t === 0, "paused clock");
      return cases.map((c, i) => {
        init(i);
        advance(10);
        apply(c.fix);
        click("ack");
        assert(ack > 8 && !$("check").disabled, "late ACK");
        assert($("step").hidden, "stabilizing");
        advance(4);
        for (const label of ["Probe", "Post", "Resolve"]) {
          assert(
            !$("step").hidden && $("step").textContent.startsWith(label),
            label,
          );
          click("step");
        }
        assert($("review").open, "resolve after late ACK");
        $("choices").children[i].click();
        init(i);
        click("ack");
        click("page");
        click("post");
        advance(3);
        assert($("feed").textContent.includes(c.hint), "secondary");
        for (const cmd of Object.values(commands)) inspect(cmd);
        apply("restart");
        assert(fixed === null, "restart shouldn't fix");
        apply(c.fix);

        click("check");
        assert($("resolve").disabled, "too early");
        advance(4);
        click("check");
        click("post");
        click("resolve");
        assert($("review").open, "review");
        $("choices").children[i].click();
        assert(
          $("report").textContent.includes("✓ Diagnosis tepat"),
          "diagnosis",
        );
        $("report").querySelector("button").click();
        assert(!ended && t === 0 && changes.size === 0, "next shift");
        advance(60);

        assert(ended && $("report").textContent.includes("Handoff"), "handoff");
        return c.fix;
      });
    });
    await page.waitForFunction(() => musicContext.state === "suspended");
    await page.reload();
    await page.check("#silent");
    await page.click("#start");
    assert(await page.evaluate(() => !musicContext && !fx.enabled && !fx.ctx));
    await page.reload();
    await page.click("#mode");
    await page.check("#silent");
    await page.click("#start");
    assert(await page.isVisible("#budget"));
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    const hard = await page.evaluate(() => {
      function check(ok, msg) {
        if (!ok) throw Error(msg + " tick " + t + " loss " + loss);
      }
      function advance(n) {
        while (n--) tick();
      }
      function applyChange(key) {
        document.querySelector('[data-key="' + key + '"]').click();
        $("apply").click();
        advance(actions[key][2]);
      }
      return rotation.map((pair, i) => {
        for (const plan of ["fast", "cap", "shed"]) {
          init(i);
          $("ack").click();
          inspect("hosts status");
          inspect("queue status");
          $("post").click();
          if (plan !== "fast") {
            advance(10);
            check(storm, "expected storm");
            applyChange(plan);
          }
          const [one, two] = pair.faults;
          applyChange(one.fix);
          check(
            active(two) && !active(one) && fixed === null,
            "partial mitigation",
          );
          applyChange(two.fix);
          $("post").click();
          for (let n = 0; n < 15 && stable < 4; n++) tick();
          check(
            !storm && !backlog && stable >= 4 && !ended,
            "recovery " + plan,
          );
          $("check").click();
          $("post").click();
          $("resolve").click();
          check($("review").open, "review");
          $("choices").children[i].click();
          check($("report").textContent.includes("✓ Diagnosis tepat"), "pair");
          if (plan === "fast")
            check($("report").textContent.includes("RANK S"), "rank");
        }
        init(i);
        advance(10);
        for (const fault of pair.faults) applyChange(fault.fix);
        check(
          !ended && storm && fixed === null,
          "retry storm must outlive initial faults",
        );
        init(i);
        advance(60);
        check(ended && loss >= limit && t < 60, "impact limit");
        $("report").querySelector("button").click();
        check(!storm && backlog === 200 && loss === 0, "clean replay");
        return pair.faults.map((c) => c.fix);
      });
    });
    console.log("Hardcore:", hard);
    for (const hard of [false, true]) {
      const old = pathToFileURL(__dirname + "/shift.html").href;
      await page.goto(old + (hard ? "?mode=hardcore" : ""));
      await page.waitForURL((url) => url.pathname.endsWith("/index.html"));
      assert.equal(await page.evaluate(() => hardcore), hard);
    }
    for (const mode of ["career", "blackout"]) {
      const url =
        pathToFileURL(__dirname + "/index.html").href +
        "?mode=" +
        mode +
        "&seed=716&case=S04";
      await page.goto(url);
      await page.check("#silent");
      await page.click("#start");
      await page.click("#ack");
      await page.fill("#cmd", "logs checkout --tail 1");
      await page.press("#cmd", "Enter");
      assert.equal((await page.innerText("#output")).split("\n").length, 2);
      await page.selectOption("#services", { index: 1 });
      assert(
        await page.evaluate(() =>
          graphs[0].textContent.includes($("services").value.toUpperCase()),
        ),
      );
      const ids = await page.evaluate(() => faults().map((c) => c.id));
      await page.click("#replay");
      await page.check("#silent");
      await page.click("#start");
      assert.deepEqual(
        await page.evaluate(() => faults().map((c) => c.id)),
        ids,
      );
      const done = await page.evaluate(() => {
        function check(ok, msg) {
          if (!ok) throw Error(faults()[0].id + " " + msg + " t=" + t);
        }
        function advance(n) {
          for (let i = 0; i < n; i++) tick();
        }
        function apply(key) {
          const b = document.querySelector('[data-key="' + key + '"]');
          check(b && !b.disabled, "unavailable " + key);
          b.click();
          $("apply").click();
          advance(actions[key][2]);
        }
        for (let i = 0; i < catalog.length; i++) {
          init(i);
          $("ack").click();
          inspect("logs checkout --tail 90");
          check(
            $("output").textContent.includes("tidak valid"),
            "invalid syntax",
          );
          inspect("trace req-999");
          check(reads.size === 0, "bad trace");
          inspect("metrics all");
          for (const c of faults())
            check(
              $("output").textContent.includes(c.evidence),
              "missing evidence",
            );
          inspect("trace latest");
          $("post").click();
          if (doubleFault) apply("cap");
          else {
            const wrong = candidates.find((c) => !active(c));
            apply(wrong.id);
            check(metrics[0] < 1 && fixed === null, "false green");
            advance(3);
            check(metrics[0] >= 1 && $("resolve").disabled, "relapse");
          }
          for (const c of faults()) apply(c.id);
          advance(4);
          check(stable >= 4, "recovery");
          $("check").click();
          $("post").click();
          $("resolve").click();
          check($("review").open, "review unavailable");
          for (const b of $("choices").children)
            if (faults().some((c) => c.cause === b.textContent)) b.click();
          $("choices").lastElementChild.click();
          check(
            ended && $("report").textContent.includes("✓ Diagnosis tepat"),
            "review failed",
          );
          check(
            document.documentElement.scrollWidth <= innerWidth,
            "mobile overflow",
          );
        }
        return completed.size;
      });
      assert.equal(done, 20);
      console.log(mode, done, "incidents passed");
    }
    assert.deepEqual(errors, []);
    console.log("Passed:", reports);
  } finally {
    await browser.close();
  }
})();
