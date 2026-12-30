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
    await page.click("#btn-start");
    await page.waitForSelector("#overlay-start", { state: "hidden" });
    await page.reload();
    await page.click('a[href="shift.html"]');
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
    assert.deepEqual(errors, []);
    console.log("Passed:", reports);
  } finally {
    await browser.close();
  }
})();
