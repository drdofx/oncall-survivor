# On-Call Survivor — Site Reliability Engineering (SRE) Simulator

Practice incident response in your browser with 20 scenarios spanning Kubernetes, PostgreSQL, Redis, Kafka, networking, and distributed systems. Use the simulated terminal and live dashboards to trace cascading failures, contain retry storms, and verify recovery.

It's Saturday, 02:13 WIB. Concert tickets just went on sale. Support wants to know if customers should retry their payments. A second, apparently unrelated alert lands as you open the dashboard. Which service should you check first?

## Play

Open `index.html` in a modern browser. **SEV-0 Blackout opens by default.** The simulator uses Indonesian dialogue and English engineering terms. It runs offline with no install, build step or runtime dependencies.

| Mode | Entry point | Challenge |
| --- | --- | --- |
| **SEV-0 · Blackout** | `index.html` | Two affected services from 20 drills, misleading alerts, retry pressure and an impact limit |
| Career | `index.html?mode=career` | Practice any of 20 single incidents with focused service metrics |
| SEV-0 Classic | `index.html?mode=classic` | The original three paired checkout incidents |
| SEV-1 · Weekend Shift | `index.html?mode=weekend` | Practice the incident lifecycle with one underlying fault |
| Friday Arcade | Select **Friday Arcade** or open `arcade.html` | Clear timed alerts, survive boss events and chase a high score |

A simulator shift lasts up to five real minutes. Select **Jeda** to pause while reading. The clock keeps running while you confirm a production change. Music and pager sounds have separate controls.

## Your first incident

1. **Acknowledge** within two simulated minutes. The pager stops. The outage continues.
2. **Investigate** with the dashboard and read-only console. Type `help` or use the buttons. Each query returns a snapshot, so rerun it after changes.
3. **Coordinate** in the war room. Post an update every three simulated minutes. Page a secondary engineer if you need another perspective.
4. **Mitigate** and watch the impact. Fixing one bottleneck may expose another. In SEV-0, check whether retries are still starving new requests.
5. **Verify** after a full minute below 1% failures and 500 ms p95 latency. Probe checkout, post a recovery update, then resolve and submit your diagnosis.

The incident commander takes over after 15 simulated minutes or, in SEV-0, at 15,000 failed requests. The post-mortem reconstructs your decisions and their consequences. Rank S requires all seven SEV-0 checks.

## Career and Blackout

Pick a symptom or take a random page. Switch the service selector to compare local failure rates and p95 against the overview. The two right-hand charts remain fleet-wide. Engineers can be wrong. A change can produce a deceptively healthy canary for 45 simulated seconds. Check the underlying evidence again under full load.

Each correctly diagnosed recovery credits its distinct case IDs. Junior starts at 0, Senior at 5, Staff at 12 and Principal at 20. Progress stays in the browser when local storage is available. Use **Replay seed** to retry the same symptoms, pairing and distractors. Example: `index.html?mode=blackout&case=S04&seed=716`. The random partner is always on a different service.

| Drills | Topics |
| --- | --- |
| S01–S04 | Connection pools, blocking transactions, payment timeouts, Redis eviction |
| S05–S08 | Readiness, Kafka lag, DNS and TLS |
| S09–S12 | Query plans, replica lag, goroutine leaks and worker OOM |
| S13–S16 | CPU throttling, inode exhaustion, hot keys and poison events |
| S17–S20 | Network policy, keep-alive resets, retry amplification and lost payment responses |

### Console

In Career and Blackout try `services`, `logs checkout --tail 3`, `trace req-100`, `metrics all`, `metrics <service>`, `hosts status` or `queue status`. Replace the service name with one from the current shift. The terminal accepts only the listed simulated queries. The classic modes use these shortcuts instead.

| Query | Evidence |
| --- | --- |
| `logs checkout` · `trace latest` | Request errors and time spent waiting on dependencies |
| `deploy history` · `kubectl get pods` | Release timing, version differences and pod health |
| `db activity` · `rails status` | Blocking transactions and payment provider health |
| `queue status` · `hosts status` | Retry pressure and host ownership in SEV-0 |

All commands, telemetry, costs and thresholds are simulated locally. The game never connects to production infrastructure.

## Development

Optionally serve the repository with `python3 -m http.server 8080 --bind 127.0.0.1` and open <http://127.0.0.1:8080/>.

With Playwright Core and Chromium installed, run `node smoke.cjs` to check all five modes, recovery paths, audio and legacy links. Set `CHROME` to a custom Chromium executable if needed.

## License

[MIT](LICENSE)
