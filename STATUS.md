# Status

Built 7 Dec 2026 for Superteam Long Tail: AI Agents with CoinGecko Data.
Deadline: 16 Dec 2026 06:59 WIB. Owner submits personally.
Polished 7 Dec 2026: Patchstack parked by owner decision, focus PoolScout.

## Done and verified

- CLI agent in TypeScript, zero dependencies, Node 22+ type stripping.
- Scoring engine: liquidity, age, churn, price violence, flow balance,
  FDV/reserves, unique traders. Every point explained by a named flag.
- Offline demo fixture (synthetic, labeled in output) so the video never
  depends on rate limits: `npm run demo`, `npm run demo:json`.
- Live mode verified against the keyless GeckoTerminal endpoint on
  7 Dec 2026: real Solana new pools ranked with explanations.
- CoinGecko key support: Demo header `x-cg-demo-api-key`, Analyst/Pro via
  `CG_API_MODE=pro` and `x-cg-pro-api-key`, endpoint
  `/onchain/networks/{network}/new_pools` per official CoinGecko docs.
  `npm run scout` and `npm run web` now load a local `.env` automatically
  (Node `--env-file-if-exists`), so the key never needs to be typed inline.
- Web UI polished for judging (`npm run web`, port 4173): batch summary
  counts, verdict filters, risk meter with 35/60 thresholds, full pool
  data grid, flags with points, "what looks fine" list, read-only stamp,
  loading, empty, and error states, CoinGecko/GeckoTerminal attribution.
  Antislop applied during the polish: field-report direction, paper and
  ink, one green accent, risk color as information only.
- JSON report now carries the full pool data (FDV, trades, unique
  traders, price changes) so the web UI and other agents see everything
  the score used.
- README strengthened for judges: scoring table with thresholds, three
  run modes (offline demo, live keyless, live with key), web UI section,
  honest limits including hand-set thresholds and snapshot nature.
- DEMO.md script updated to the new UI, still under 3 minutes.
- Tests: 5 passing (`npm test`), parser plus scoring behavior.
- .gitignore covers `.env`, `node_modules/`, `*.log`. No secrets in tree.

## Decisions

- Name: PoolScout. One job: triage new Solana pools, explain the verdict.
- Read-only only. No trading, signing, wallet, or capital anywhere.
- Risk score 0 calm to 100 riskiest, verdicts watch/caution/avoid.
- Fixture data is synthetic and says so in every output. Live numbers in
  README come from an actual development run.

## Remaining, owner actions

1. Register as a builder on the Superteam listing and claim the free
   CoinGecko Analyst API plan (available to registered builders until
   31 Dec). Copy `.env.example` to `.env`, put the key there locally,
   set `CG_API_MODE=pro`. Never commit `.env`.
2. Re-run live mode with the key: `npm run scout` and confirm the Pro
   host accepts it. If it rejects, set `CG_API_MODE=demo` and retry.
3. Approve the file list, then create the public GitHub repo and push
   this folder. Check the README renders and the demo runs from a
   fresh clone.
4. Record the demo video from DEMO.md (your voice, under 3 minutes).
5. Submit on Superteam before 16 Dec 2026 06:59 WIB with repo + video
   links. Submission is done by the owner personally.

## Next improvements if time allows

- Holder concentration and mint/freeze authority checks per token.
- Watchlist mode: rescan saved pools and report score changes.
- GT Score and honeypot signals from the Analyst megafilter endpoint.
