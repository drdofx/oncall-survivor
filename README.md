# On-Call Survivor — Friday 16:59

A zero-dependency browser arcade game where you survive Friday 16:59 PagerDuty hell as an SRE / Incident Commander.

## Play

Open `index.html` directly in any modern browser — or serve it locally:

```sh
python3 -m http.server 8080
# Open http://127.0.0.1:8080
```

Or enable **GitHub Pages** on `main` (`/`) to play straight from the browser.

## Features

- **4-Act Friday shift storyline** with live `#prod-incidents` Slack drama (`@intern-kevin`, `@pm-rina`, `@marketing-bot`, `@cto-budi`)
- **SEV-0 Boss Events** every 10 mitigated incidents (3-step sequential runbooks, bonus +1,500 pts, +1 sanity, +1 espresso):
  - *The 99% Flash Sale Tsunami*
  - *The Friday DROP INDEX Migration*
  - *The Expired TLS Cert Cascade*
- **Cascading outages** across connected cluster topology nodes when SLAs breach
- **Difficulty modes:** `CHILL` (5 sanity, relaxed SLAs, max 3 open), `STANDARD` (4 sanity, max 4 open), & `HARDCORE` (3 sanity, brutal SLAs, max 6 open, **1.5× score**, separate high scores)
- **Synthesized Web Audio SFX** (ping, fixed chime, boss siren, victory chord, mute toggle)
- **Espresso Overdrive (`C`)** — slows SLA timers by 50% for 4 seconds
- **Keyboard-first** (`1`–`6` focus, `R/B/F/K/X/D` runbook actions, `Enter`/`Space` quick restart)
- **Blameless Post-Mortem Generator** with one-click Slack copy

## License

[MIT](LICENSE)

## Weekend rotation simulator

Open [shift.html](shift.html) directly or choose **Weekend on-call simulator** from the arcade lobby. The fictional checkout service has three possible failure modes. Each run starts with the same alert. Investigate with the read-only console, acknowledge the page, coordinate in the war room, mitigate and verify before resolving. The next shift rotates to a different incident.

A 15-minute simulated shift takes five minutes. Pause to read evidence. Change confirmation keeps the clock running. Probe after one stable minute, then post a recovery update. The review covers diagnosis, impact and operational trade-offs.

All telemetry, costs and runbook thresholds are illustrative. The console accepts only predefined queries and never connects to real infrastructure.

Optional regression check with Playwright Core installed: run `node smoke.cjs`. Set `CHROME` to an existing Chromium executable if needed.

Weekend audio starts when you answer the pager. Use **Mulai tanpa suara** to start silently, or toggle music and SFX independently during the shift. The pager repeats until ACK. The original instrumental loop gets louder during changes and quieter during recovery. Pause stops playback.

If you mitigated before ACK, acknowledge when ready. The incident header shows the remaining stability window and then offers the next action (probe, post recovery, resolve). Production changes stay locked during recovery.

The new 38.4-second instrumental is embedded in `score.js` for offline use. Web Audio loops a single decoded buffer without reloading the track.

## SEV-0 · Hardcore

Choose **Hardcore simulator** in the lobby or switch modes on the pager screen. Two faults overlap in each of three incident combinations. Compare evidence across services and check whether a host alert affects the checkout fleet. Use `queue status` and `hosts status` alongside the existing console commands.

Retries can saturate workers and keep checkout down after the original faults clear. The commander takes over at 15,000 failed requests or 15 simulated minutes. The post-mortem grades response, diagnosis, communication, impact and cascade prevention. Rank S requires all seven checks.
