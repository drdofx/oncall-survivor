# On-Call Survivor — Friday 16:59

A tiny zero-dependency browser arcade game for backend engineers who tried to log off on Friday afternoon.

## Play

Open `index.html` directly in any modern browser — or serve it locally:

```sh
python3 -m http.server 8080
# Open http://127.0.0.1:8080
```

## Features

- Live cluster topology with animated wires and pulsing alert states
- 16 chaotic backend/on-call incidents (retry storms, `UPDATE` without `WHERE`, Friday deploys, PM "quick 5-min calls")
- Synthesized Web Audio sound effects (zero external audio files, mute toggle included)
- Espresso Overdrive power-up (`C`) that slows SLA timers by 50% for 4 seconds
- Keyboard-driven (`1`–`6` focus, `R/B/F/K/X/D` runbook actions) or click
- Shareable **Blameless Incident Post-Mortem** generator with one-click Slack copy + `localStorage` high score

## License

[MIT](LICENSE)
