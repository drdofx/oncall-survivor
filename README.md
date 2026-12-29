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
