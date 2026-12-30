# On-Call Survivor

A browser-based SRE simulator. Answer a 2 AM SEV-0 page, trace overlapping checkout failures, contain retry storms, and lead the war room before 15,000 requests fail.

It's Saturday, 02:13 WIB. Concert tickets just went on sale. Support wants to know if customers should retry their payments. A CPU alert lands as you open the dashboard. Is that host even serving checkout?

## Play

Open `index.html` in a modern browser. **SEV-0 opens by default.** The simulator uses Indonesian dialogue and English engineering terms. It runs offline with no install, build step or runtime dependencies.

| Mode | Entry point | Challenge |
| --- | --- | --- |
| **SEV-0 · Hardcore** | `index.html` | Two simultaneous faults, misleading alerts, a retry queue and a hard impact limit |
| SEV-1 · Weekend Shift | Select **Weekend Shift** on the pager | Practice the incident lifecycle with one underlying fault |
| Friday Arcade | Select **Friday Arcade** or open `arcade.html` | Clear timed alerts, survive boss events and chase a high score |

A simulator shift lasts up to five real minutes. Select **Jeda** to pause while reading. The clock keeps running while you confirm a production change. Music and pager sounds have separate controls.

## Your first incident

1. **Acknowledge** within two simulated minutes. The pager stops. The outage continues.
2. **Investigate** with the dashboard and read-only console. Type `help` or use the buttons. Each query returns a snapshot, so rerun it after changes.
3. **Coordinate** in the war room. Post an update every three simulated minutes. Page a secondary engineer if you need another perspective.
4. **Mitigate** and watch the impact. Fixing one bottleneck may expose another. In SEV-0, check whether retries are still starving new requests.
5. **Verify** after a full minute below 1% failures and 500 ms p95 latency. Probe checkout, post a recovery update, then resolve and submit your diagnosis.

The incident commander takes over after 15 simulated minutes or, in SEV-0, at 15,000 failed requests. The post-mortem reconstructs your decisions and their consequences. Rank S requires all seven SEV-0 checks.

## Console

| Query | Evidence |
| --- | --- |
| `logs checkout` · `trace latest` | Request errors and time spent waiting on dependencies |
| `deploy history` · `kubectl get pods` | Release timing, version differences and pod health |
| `db activity` · `rails status` | Blocking transactions and payment provider health |
| `queue status` · `hosts status` | Retry pressure and host ownership in SEV-0 |

All commands, telemetry, costs and thresholds are simulated locally. The game never connects to production infrastructure.

## Development

Optionally serve the repository with `python3 -m http.server 8080` and open <http://127.0.0.1:8080/>.

With Playwright Core and Chromium installed, run `node smoke.cjs` to check all three modes, recovery paths, audio and legacy links. Set `CHROME` to a custom Chromium executable if needed.

## License

[MIT](LICENSE)
